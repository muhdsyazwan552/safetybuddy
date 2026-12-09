<?php

namespace App\Http\Controllers;

use App\Mail\ProviderMail;
use App\Models\AccountType;
use App\Models\Company;
use App\Models\ProviderEmail;
use App\Models\SubscriptionsCompany;
use App\Support\SeriesCodes;
use App\Support\UploadedAssets;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** The two emails a Training Provider sends: payment guide (before the code) and receipt (after activation). */
class ProviderEmailController extends Controller
{
    /** The email exactly as it would be sent, for the preview window. Nothing is sent or saved. */
    public function preview(Request $request, int $trainee, string $type)
    {
        [$mail] = $this->compose($request, $trainee, $type, false);

        return response()->json(['html' => $mail->render(), 'to' => $mail->data['customer']['email']]);
    }

    public function send(Request $request, int $trainee, string $type)
    {
        [$mail, $record] = $this->compose($request, $trainee, $type, true);
        $to = $mail->data['customer']['email'];

        try {
            // one transaction: a failed email does not use up a receipt number
            DB::transaction(function () use ($request, $mail, $record, $to, $type) {
                if ($type === 'receipt') {
                    $record['receipt_no'] = ProviderEmail::where('type', 'receipt')->where('subscription_id', $record['subscription_id'])->value('receipt_no')
                        ?? SeriesCodes::nextReceiptNo($request->user()->company);
                    $mail->data['receiptNo'] = $record['receipt_no'];
                }
                Mail::to($to)->send($mail);
                ProviderEmail::create($record + ['sent_to' => $to, 'sent_by' => $request->user()->id]);
            });
        } catch (\Throwable $exception) {
            report($exception);
            throw ValidationException::withMessages(['send' => 'The email could not be sent. Please try again.']);
        }

        return back()->with('success', ($type === 'receipt' ? 'Receipt' : 'Payment guide')." sent to {$to}.");
    }

    /** The QR picture itself, so it is part of the email and does not stop showing when a file link expires. */
    private function paymentQr(?string $path): ?array
    {
        if (! $path) {
            return null;
        }
        try {
            $disk = UploadedAssets::disk($path);
            $content = $disk->get($path);

            return $content ? ['content' => $content, 'mime' => $disk->mimeType($path) ?: 'image/png'] : null;
        } catch (\Throwable $exception) {
            // the bank details are enough to pay, so a missing picture does not block the email
            report($exception);

            return null;
        }
    }

    /**
     * The preview shows the template before anything is filled in; sending needs the amount and, for the guide, the bank details.
     *
     * @return array{0: ProviderMail, 1: array} the email and the row to keep once it is sent
     */
    private function compose(Request $request, int $trainee, string $type, bool $sending): array
    {
        $provider = $request->user()->company;
        abort_unless($provider && (int) $provider->account_type_id === AccountType::TRAINING_PROVIDER, 403, 'Only Training Providers can send these emails.');
        abort_unless(in_array($type, ['guide', 'receipt'], true), 404);
        $customer = Company::where('training_provider_company_id', $provider->id)->findOrFail($trainee);
        $to = $customer->email ?: $customer->users()->value('email');
        if (! $to) {
            throw ValidationException::withMessages(['send' => 'This company has no email address.']);
        }

        $input = $request->validate([
            'amount' => [$sending ? 'required' : 'nullable', 'numeric', 'min:1', 'max:1000000'],
            'note' => ['nullable', 'string', 'max:1000'],
            'payment_date' => [$type === 'receipt' ? 'required' : 'nullable', 'date', 'before_or_equal:today'],
            'payment_method' => [$type === 'receipt' ? 'required' : 'nullable', Rule::in(ProviderEmail::METHODS)],
        ], ['amount.required' => 'Enter the amount to pay.']);
        $amount = isset($input['amount']) ? (float) $input['amount'] : null;
        $note = $input['note'] ?? null;

        $subscription = null;
        if ($type === 'guide') {
            if ($sending && (! $provider->bank_name || ! $provider->bank_account_no || ! $provider->bank_account_name)) {
                throw ValidationException::withMessages(['send' => 'Add your bank details in Payment Details first.']);
            }
        } else {
            $subscription = SubscriptionsCompany::where('company_id', $customer->id)->where('is_trial', false)
                ->whereHas('module', fn ($module) => $module->where('code', 'SB360-WSIS'))
                ->where('status', 'active')->whereDate('end_date', '>=', today())
                ->latest('end_date')->first();
            if (! $subscription) {
                throw ValidationException::withMessages(['send' => 'A receipt can be sent only while the package is active.']);
            }
        }

        $address = implode(', ', array_filter(
            [$provider->address, trim($provider->postcode.' '.$provider->city), $provider->state],
            fn ($part) => ! in_array(trim((string) $part), ['', '-'], true),
        ));
        $data = [
            'provider' => $provider->only(['name', 'registration_no', 'email', 'contact', 'whatsapp', 'bank_name', 'bank_account_no', 'bank_account_name']) + ['address' => $address],
            'customer' => ['name' => $customer->name, 'code' => $customer->code, 'email' => $to],
            'qr' => $type === 'guide' ? $this->paymentQr($provider->payment_qr_path) : null,
            'amount' => $amount,
            'note' => $note,
            // the website address (APP_URL), not whatever address the sender happens to be browsing
            'loginUrl' => rtrim(config('app.url'), '/').'/login',
            'receiptNo' => $subscription ? (ProviderEmail::where('type', 'receipt')->where('subscription_id', $subscription->id)->value('receipt_no') ?? '(given when sent)') : null,
            'paymentDate' => isset($input['payment_date']) ? \Illuminate\Support\Carbon::parse($input['payment_date'])->format('d M Y') : null,
            'paymentMethod' => $input['payment_method'] ?? null,
            'startDate' => $subscription?->start_date?->format('d M Y'),
            'endDate' => $subscription?->end_date?->format('d M Y'),
        ];
        $record = [
            'provider_company_id' => $provider->id,
            'company_id' => $customer->id,
            'subscription_id' => $subscription?->id,
            'type' => $type,
            'amount' => $amount,
            'payment_date' => $type === 'receipt' ? $input['payment_date'] : null,
            'payment_method' => $type === 'receipt' ? $input['payment_method'] : null,
            'note' => $note,
        ];

        return [new ProviderMail($type, $data), $record];
    }
}

<?php

namespace App\Http\Controllers;

use App\Support\UploadedAssets;
use App\Models\Company;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CompanyDetailsController extends Controller
{
    /**
     * Company profile page for the logged-in company account.
     */
    public function show(): RedirectResponse
    {
        return redirect('/profile#company');
    }

    /**
     * Update the company's own details.
     */
    public function update(Request $request): RedirectResponse
    {
        $company = Company::findOrFail(Auth::user()->company_id);

        \App\Support\Phone::normalizeRequest($request, 'contact', 'whatsapp');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'registration_no' => ['nullable', 'string', 'max:100'],
            'email' => ['nullable', 'email', 'max:255'],
            'contact' => ['nullable', new \App\Rules\MalaysianPhone],
            'whatsapp' => ['nullable', new \App\Rules\MalaysianPhone],
            'address' => ['nullable', 'string', 'max:1000'],
            'city' => ['nullable', 'string', 'max:100'],
            'postcode' => ['nullable', 'string', 'max:10'],
            'state' => ['nullable', 'string', 'in:'.implode(',', \App\Http\Controllers\PublicTrainingProviderController::STATES)],
        ]);

        // only a real change of the name counts (extra spaces do not)
        $normalise = fn (?string $name) => trim(preg_replace('/\s+/', ' ', (string) $name));
        $validated['name'] = $normalise($validated['name']) === $normalise($company->name) ? $company->name : $normalise($validated['name']);

        $moved = \Illuminate\Support\Facades\DB::transaction(function () use ($company, $validated) {
            $company = Company::whereKey($company->id)->lockForUpdate()->firstOrFail();
            $company->fill($validated);

            // the name may be changed only NAME_CHANGE_LIMIT times; after that it stays as it is
            if ($company->isDirty('name')) {
                if ($company->nameChangesLeft() === 0) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'name' => 'The company name has already been changed '.Company::NAME_CHANGE_LIMIT.' times and is now permanent. WhatsApp us at '.\App\Support\SystemMail::SUPPORT_WHATSAPP.' if it must be corrected.',
                    ]);
                }
                $company->name_changes = (int) $company->name_changes + 1;
            }

            $moved = $company->isDirty(['address', 'city', 'postcode', 'state']);
            $company->save();

            return $moved;
        });
        $company->refresh();

        // work out the map position again only when the address changed
        if ($moved) {
            $point = \App\Services\Geocoder::locate($company->address, $company->city, $company->postcode, $company->state);
            $company->update(['latitude' => $point[0] ?? null, 'longitude' => $point[1] ?? null]);
        }

        return redirect('/profile#company')->with('success', 'Company details updated');
    }

    /** Training Provider's bank details for its payment guide email. */
    public function updatePayment(Request $request): RedirectResponse
    {
        $company = $this->providerCompany($request);
        $company->update($request->validate([
            'bank_name' => ['nullable', 'string', 'max:100'],
            'bank_account_no' => ['nullable', 'string', 'max:50', 'regex:/^[0-9\- ]+$/'],
            'bank_account_name' => ['nullable', 'string', 'max:150'],
            'email_note' => ['nullable', 'string', 'max:1000'],
        ], ['bank_account_no.regex' => 'The account number may contain digits, spaces and dashes only.']));

        return redirect('/profile#payment')->with('success', 'Payment details saved');
    }

    /** Optional payment QR (e.g. DuitNow) that a Training Provider puts in its payment guide email. */
    public function uploadQr(Request $request): RedirectResponse
    {
        $company = $this->providerCompany($request);
        // small on purpose: the image travels inside every email
        $validated = $request->validate(
            ['qr' => ['required', 'mimes:jpg,jpeg,png', 'max:2048']],
            ['qr.mimes' => 'The QR image must be a JPG or PNG.', 'qr.max' => 'The QR image may be up to 2 MB.'],
        );

        $oldPath = $company->payment_qr_path;
        try {
            $newPath = UploadedAssets::store($validated['qr'], "companies/{$company->id}/payment-qr");
        } catch (\League\Flysystem\UnableToWriteFile $e) {
            return back()->withErrors(['qr' => 'The QR image could not be saved. Please try again.']);
        }

        try {
            $company->update(['payment_qr_path' => $newPath]);
        } catch (\Throwable $exception) {
            UploadedAssets::delete($newPath);
            throw $exception;
        }

        if ($oldPath) {
            UploadedAssets::delete($oldPath);
        }

        return redirect('/profile#payment')->with('success', 'Payment QR updated');
    }

    public function removeQr(Request $request): RedirectResponse
    {
        $company = $this->providerCompany($request);
        if ($path = $company->payment_qr_path) {
            $company->update(['payment_qr_path' => null]);
            UploadedAssets::delete($path);
        }

        return redirect('/profile#payment')->with('success', 'Payment QR removed');
    }

    private function providerCompany(Request $request): Company
    {
        $company = Company::findOrFail($request->user()->company_id);
        abort_unless((int) $company->account_type_id === \App\Models\AccountType::TRAINING_PROVIDER, 403);

        return $company;
    }

    public function uploadLogo(Request $request): RedirectResponse
    {
        $company = Company::findOrFail($request->user()->company_id);
        $validated = $request->validate([
            'logo' => ['required', 'mimes:jpg,jpeg,png', 'max:10240'],
        ]);

        $oldPath = $company->logo_path;
        try {
            $newPath = UploadedAssets::store($validated['logo'], "companies/{$company->id}/logos");
        } catch (\League\Flysystem\UnableToWriteFile $e) {
            return back()->withErrors(['logo' => 'The logo could not be saved. Please try again.']);
        }

        try {
            $company->update(['logo_path' => $newPath]);
        } catch (\Throwable $exception) {
            UploadedAssets::delete($newPath);
            throw $exception;
        }

        if ($oldPath) {
            UploadedAssets::delete($oldPath);
        }

        return redirect('/profile#company')->with('success', 'Company logo updated');
    }
}

<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#f4f4f0;font-family:Arial,Helvetica,sans-serif;color:#1f2933;font-size:14px;line-height:1.55;">
<div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;">
    @include('emails.partials.provider-header')

    <div style="padding:28px;">
        <h1 style="margin:0 0 8px;font-size:22px;">Welcome, {{ $customer['name'] }}!</h1>
        <p style="margin:0 0 8px;color:#4b5563;">Thank you for joining the training with <strong>{{ $provider['name'] }}</strong>. We are glad to have you with us. Follow these 4 steps to start using Safety Buddy.</p>

        @php($stepStyle = 'width:28px;height:28px;line-height:28px;border-radius:14px;background:#f2c94c;color:#1f2933;font-weight:bold;text-align:center;')
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
            <tr>
                <td width="42" style="padding-top:20px;vertical-align:top;"><div style="{{ $stepStyle }}">1</div></td>
                <td style="padding-top:20px;vertical-align:top;">
                    <div style="font-size:16px;font-weight:bold;padding:3px 0 10px;">Make payment</div>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #f0e2ae;">
                        <tr><td bgcolor="#fdf7e3" style="background:#fdf7e3;padding:12px 16px;">
                            <div style="color:#6b7280;font-size:12px;">Amount to pay</div>
                            <div style="font-size:26px;font-weight:bold;">{{ $amount !== null ? 'RM '.number_format($amount, 2) : 'RM ______' }}</div>
                        </td></tr>
                        <tr><td style="padding:8px 16px 12px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                                <tr><td style="padding:4px 0;color:#6b7280;width:130px;">Bank</td><td style="padding:4px 0;">{{ $provider['bank_name'] ?: '(not set yet)' }}</td></tr>
                                <tr><td style="padding:4px 0;color:#6b7280;">Account number</td><td style="padding:4px 0;font-size:16px;font-weight:bold;">{{ $provider['bank_account_no'] ?: '(not set yet)' }}</td></tr>
                                <tr><td style="padding:4px 0;color:#6b7280;">Account name</td><td style="padding:4px 0;">{{ $provider['bank_account_name'] ?: '(not set yet)' }}</td></tr>
                            </table>
                            @if (! empty($qr))
                                <div style="text-align:center;border-top:1px dashed #e5e7eb;margin-top:10px;padding-top:12px;">
                                    <div style="color:#6b7280;font-size:12px;padding-bottom:8px;">Or scan this QR code to pay</div>
                                    <img src="{{ $message->embedData($qr['content'], 'payment-qr', $qr['mime']) }}" alt="Payment QR code" width="200" style="display:inline-block;max-width:200px;height:auto;border:1px solid #e5e7eb;padding:6px;">
                                </div>
                            @endif
                        </td></tr>
                    </table>
                </td>
            </tr>
            <tr>
                <td style="padding-top:20px;vertical-align:top;"><div style="{{ $stepStyle }}">2</div></td>
                <td style="padding-top:20px;vertical-align:top;">
                    <div style="font-size:16px;font-weight:bold;padding:3px 0 4px;">Send us your payment proof</div>
                    <div style="color:#4b5563;">Reply to this email with your payment slip.
                    @if ($provider['whatsapp'])
                        You can also send it by WhatsApp to <strong>{{ $provider['whatsapp'] }}</strong>.
                    @endif
                    </div>
                </td>
            </tr>
            <tr>
                <td style="padding-top:20px;vertical-align:top;"><div style="{{ $stepStyle }}">3</div></td>
                <td style="padding-top:20px;vertical-align:top;">
                    <div style="font-size:16px;font-weight:bold;padding:3px 0 4px;">Receive your activation code</div>
                    <div style="color:#4b5563;">We will give you the code after we confirm your payment.</div>
                </td>
            </tr>
            <tr>
                <td style="padding-top:20px;vertical-align:top;"><div style="{{ $stepStyle }}">4</div></td>
                <td style="padding-top:20px;vertical-align:top;">
                    <div style="font-size:16px;font-weight:bold;padding:3px 0 4px;">Activate your account</div>
                    <div style="color:#4b5563;">Sign in, enter the activation code exactly as given (including the dashes), then press <strong>Activate</strong>. Your package runs for one year.</div>
                </td>
            </tr>
        </table>

        @if ($note)
            <div style="margin:22px 0 0;padding:12px 14px;background:#fdf7e3;border-left:4px solid #f2c94c;white-space:pre-line;">{{ $note }}</div>
        @endif

        <div style="text-align:center;padding:26px 0 4px;">
            <a href="{{ $loginUrl }}" style="display:inline-block;background:#f2c94c;color:#1f2933;font-weight:bold;text-decoration:none;padding:13px 30px;border-radius:8px;">Sign in to activate</a>
            <div style="font-size:12px;color:#9ca3af;padding-top:8px;">{{ $loginUrl }}</div>
        </div>

        <p style="margin:22px 0 0;">Thank you,<br><strong>{{ $provider['name'] }}</strong>
        @if ($provider['contact'])
            <br>{{ $provider['contact'] }}
        @endif
        </p>
    </div>

    <div style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:14px 28px;font-size:12px;color:#9ca3af;text-align:center;">
        Payment is made to {{ $provider['name'] }}, not to Safety Buddy. Never share your login password.
    </div>
</div>
</body>
</html>

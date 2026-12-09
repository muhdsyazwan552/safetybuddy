<!doctype html>
<html lang="en">
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:24px;background:#ffffff;font-family:DejaVu Sans,Arial,Helvetica,sans-serif;color:#1f2933;font-size:14px;">
<div style="max-width:600px;margin:0 auto;border:1px solid #e5e7eb;">
    @include('emails.partials.provider-header')
<div style="padding:28px;">
    <h2 style="margin:0;">OFFICIAL RECEIPT</h2>
    <p style="margin:10px 0 0;line-height:1.6;">
        <strong>{{ $provider['name'] }}</strong>
        @if ($provider['registration_no'])<br>SSM {{ $provider['registration_no'] }}@endif
        @if ($provider['address'])<br>{{ $provider['address'] }}@endif
        @if ($provider['email'] || $provider['contact'])<br>{{ implode(' | ', array_filter([$provider['contact'], $provider['email']])) }}@endif
    </p>

    <table style="width:100%;border-collapse:collapse;margin-top:20px;">
        <tr><td style="padding:5px 0;color:#6b7280;width:150px;">Receipt no.</td><td style="padding:5px 0;"><strong>{{ $receiptNo }}</strong></td></tr>
        <tr><td style="padding:5px 0;color:#6b7280;">Payment date</td><td style="padding:5px 0;">{{ $paymentDate }}</td></tr>
        <tr><td style="padding:5px 0;color:#6b7280;">Received from</td><td style="padding:5px 0;"><strong>{{ $customer['name'] }}</strong> ({{ $customer['code'] }})</td></tr>
        <tr><td style="padding:5px 0;color:#6b7280;">Paid by</td><td style="padding:5px 0;">{{ $paymentMethod }}</td></tr>
    </table>

    <table style="width:100%;border-collapse:collapse;margin-top:20px;">
        <tr style="background:#1f2933;color:#ffffff;"><td style="padding:10px;">Description</td><td style="padding:10px;text-align:right;">Amount</td></tr>
        <tr><td style="padding:10px;border-bottom:1px solid #e5e7eb;">Safety Buddy training package<br><span style="color:#6b7280;font-size:12px;">Active {{ $startDate }} to {{ $endDate }}</span></td><td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;">RM {{ $amount !== null ? number_format($amount, 2) : '______' }}</td></tr>
        <tr><td style="padding:10px;text-align:right;"><strong>Total paid</strong></td><td style="padding:10px;text-align:right;"><strong>RM {{ $amount !== null ? number_format($amount, 2) : '______' }}</strong></td></tr>
    </table>

    @if ($note)
        <p style="margin:18px 0 0;white-space:pre-line;">{{ $note }}</p>
    @endif

    <p style="margin:24px 0 0;font-size:12px;color:#9ca3af;">Computer generated receipt issued by {{ $provider['name'] }}. No signature is required.</p>
</div>
</div>
</body>
</html>

@extends('emails.layouts.standard')

@php($row = 'padding:9px 0;border-bottom:1px solid #f0f0f0;')

@section('title', 'Welcome, Training Provider')
@section('subtitle', 'Training Provider · '.$companyName)

@section('content')
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>

    <p style="margin:0 0 16px;">Congratulations, and welcome aboard! <strong>{{ $companyName }}</strong> is now a verified <strong>Training Provider</strong> on Safety Buddy, and your Training Provider dashboard is open.</p>

    <p style="margin:0 0 20px;">You can now bring the companies you train onto Safety Buddy, sell them packages with activation codes, and follow their progress from one place.</p>

    <p style="margin:0 0 8px;font-weight:bold;">Your Training Provider details</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:16px;">
        <tr><td style="{{ $row }}color:#6b7280;width:150px;">Company</td><td style="{{ $row }}font-weight:bold;">{{ $companyName }}</td></tr>
        @if(!empty($registrationNo))
        <tr><td style="{{ $row }}color:#6b7280;">Registration no.</td><td style="{{ $row }}">{{ $registrationNo }}</td></tr>
        @endif
        <tr><td style="{{ $row }}color:#6b7280;">Login email</td><td style="{{ $row }}">{{ $email }}</td></tr>
        @if(!empty($validUntil))
        <tr><td style="{{ $row }}color:#6b7280;">Valid until</td><td style="{{ $row }}">{{ $validUntil }}</td></tr>
        @endif
    </table>

    {{-- Reference code: the one thing they share --}}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #f0e2ae;margin-bottom:24px;">
        <tr><td bgcolor="#fdf7e3" style="background:#fdf7e3;padding:14px 16px;text-align:center;">
            <div style="color:#6b7280;font-size:12px;">Your reference code</div>
            <div style="font-size:26px;font-weight:bold;letter-spacing:3px;font-family:Consolas,Menlo,monospace;">{{ $referenceCode }}</div>
            <div style="color:#4b5563;font-size:13px;padding-top:4px;">Give this code to your trainees. They enter it in Safety Buddy to link their company to you.</div>
            @if(!empty($registerUrl))
            <div style="font-size:12px;padding-top:8px;">Or share your registration link: <a href="{{ $registerUrl }}" style="color:#a16207;">{{ $registerUrl }}</a></div>
            @endif
        </td></tr>
    </table>

    <p style="margin:0 0 8px;font-weight:bold;">Get started in 4 steps</p>
    <ol style="margin:0 0 24px;padding-left:20px;">
        <li style="padding-bottom:6px;"><strong>Add your payment details.</strong> Enter your bank account and payment QR code, so your trainees know where to pay you.</li>
        <li style="padding-bottom:6px;"><strong>Buy activation codes.</strong> Order codes under <strong>Purchase</strong>. They become available once we confirm your payment.</li>
        <li style="padding-bottom:6px;"><strong>Bring in your trainees.</strong> Share your reference code or registration link. Linked companies appear under <strong>Trainees</strong>.</li>
        <li><strong>Send the payment guide and receipt.</strong> From each trainee's page, email them the payment guide, then give them an activation code and send the receipt once they have paid.</li>
    </ol>

    <div style="text-align:center;padding:4px 0 8px;">
        <a href="{{ $dashboardUrl }}" style="display:inline-block;background:#f2c94c;color:#1f2933;font-weight:bold;text-decoration:none;padding:13px 30px;border-radius:8px;">Open Training Provider dashboard</a>
        <div style="font-size:12px;color:#9ca3af;padding-top:8px;">{{ $dashboardUrl }}</div>
    </div>
@endsection

@section('footnote', 'Need help? WhatsApp us at 016-8865619.')

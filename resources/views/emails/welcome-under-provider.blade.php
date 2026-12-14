@extends('emails.layouts.standard')

@php($stepStyle = 'width:28px;height:28px;line-height:28px;border-radius:14px;background:#f2c94c;color:#1f2933;font-weight:bold;text-align:center;')

@section('title', 'Welcome to Safety Buddy')
@section('subtitle', 'Training with '.$providerName)

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">Welcome, {{ $name }}!</h1>
    <p style="margin:0 0 16px;color:#4b5563;">Thank you for registering <strong>{{ $companyName }}</strong> with Safety Buddy. Your email is verified and your company is linked to your Training Provider. Follow these steps to activate your account.</p>

    {{-- Who to contact for payment and the code --}}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #f0e2ae;">
        <tr><td bgcolor="#fdf7e3" style="background:#fdf7e3;padding:12px 16px;">
            <div style="color:#6b7280;font-size:12px;">Your Training Provider</div>
            <div style="font-size:17px;font-weight:bold;">{{ $providerName }}</div>
            @if(!empty($providerContact) || !empty($providerEmail))
            <div style="color:#4b5563;padding-top:2px;">{{ implode(' · ', array_filter([$providerContact ?? null, $providerEmail ?? null])) }}</div>
            @endif
        </td></tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        <tr>
            <td width="42" style="padding-top:20px;vertical-align:top;"><div style="{{ $stepStyle }}">1</div></td>
            <td style="padding-top:20px;vertical-align:top;">
                <div style="font-size:16px;font-weight:bold;padding:3px 0 4px;">Receive the payment guide</div>
                <div style="color:#4b5563;">{{ $providerName }} will email you the amount to pay and their payment details.</div>
            </td>
        </tr>
        <tr>
            <td style="padding-top:20px;vertical-align:top;"><div style="{{ $stepStyle }}">2</div></td>
            <td style="padding-top:20px;vertical-align:top;">
                <div style="font-size:16px;font-weight:bold;padding:3px 0 4px;">Make payment to {{ $providerName }}</div>
                <div style="color:#4b5563;">Pay your Training Provider directly and send them your payment proof.</div>
            </td>
        </tr>
        <tr>
            <td style="padding-top:20px;vertical-align:top;"><div style="{{ $stepStyle }}">3</div></td>
            <td style="padding-top:20px;vertical-align:top;">
                <div style="font-size:16px;font-weight:bold;padding:3px 0 4px;">Get your activation code</div>
                <div style="color:#4b5563;">{{ $providerName }} gives you the code once they confirm your payment.</div>
            </td>
        </tr>
        <tr>
            <td style="padding-top:20px;vertical-align:top;"><div style="{{ $stepStyle }}">4</div></td>
            <td style="padding-top:20px;vertical-align:top;">
                <div style="font-size:16px;font-weight:bold;padding:3px 0 4px;">Sign in and activate</div>
                <div style="color:#4b5563;">Sign in with the email and password you registered with. On the <strong>Plans</strong> page, open <strong>I want to join SB Training Program</strong>, enter the code exactly as given (including the dashes) and press <strong>Activate</strong>. Your package runs for one year.</div>
            </td>
        </tr>
    </table>

    <div style="text-align:center;padding:26px 0 4px;">
        <a href="{{ $loginUrl }}" style="display:inline-block;background:#f2c94c;color:#1f2933;font-weight:bold;text-decoration:none;padding:13px 30px;border-radius:8px;">Sign in to activate</a>
        <div style="font-size:12px;color:#9ca3af;padding-top:8px;">{{ $loginUrl }}</div>
    </div>
@endsection

@section('footnote', 'Payment is made to '.$providerName.', not to Safety Buddy. For payment questions, please contact '.$providerName.' directly.')

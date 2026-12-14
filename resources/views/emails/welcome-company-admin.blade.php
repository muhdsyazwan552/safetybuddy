@extends('emails.layouts.standard')

@php
    $stepStyle = 'width:28px;height:28px;line-height:28px;border-radius:14px;background:#f2c94c;color:#1f2933;font-weight:bold;text-align:center;';
    $optionTitle = 'font-size:15px;font-weight:bold;padding-bottom:4px;';
@endphp

@section('title', 'Welcome to Safety Buddy')

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">Welcome, {{ $name }}!</h1>
    <p style="margin:0 0 8px;color:#4b5563;">Thank you for registering <strong>{{ $companyName }}</strong> with Safety Buddy. Your email is verified and your account is ready. Here is how to get started.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        {{-- Step 1: sign in --}}
        <tr>
            <td width="42" style="padding-top:20px;vertical-align:top;"><div style="{{ $stepStyle }}">1</div></td>
            <td style="padding-top:20px;vertical-align:top;">
                <div style="font-size:16px;font-weight:bold;padding:3px 0 4px;">Sign in</div>
                <div style="color:#4b5563;">Open the Safety Buddy login page and sign in with the email and password you registered with.</div>
                <div style="padding-top:12px;">
                    <a href="{{ $loginUrl }}" style="display:inline-block;background:#f2c94c;color:#1f2933;font-weight:bold;text-decoration:none;padding:11px 24px;border-radius:8px;">Sign in to Safety Buddy</a>
                </div>
            </td>
        </tr>

        {{-- Step 2: choose a path --}}
        <tr>
            <td style="padding-top:24px;vertical-align:top;"><div style="{{ $stepStyle }}">2</div></td>
            <td style="padding-top:24px;vertical-align:top;">
                <div style="font-size:16px;font-weight:bold;padding:3px 0 4px;">Open the Plans page and choose one option</div>
                <div style="color:#4b5563;padding-bottom:12px;">After you sign in, you go to the <strong>Plans</strong> page. Choose the option that fits your company:</div>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #e5e7eb;">
                    <tr><td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;">
                        <div style="{{ $optionTitle }}">A. Buy a plan</div>
                        <div style="color:#4b5563;">For companies buying directly from Safety Buddy.</div>
                        <ol style="margin:6px 0 0;padding-left:18px;color:#4b5563;">
                            <li>Open the <strong>Buy a plan</strong> tab and choose your package.</li>
                            <li>Place your order and pay through WhatsApp at <strong>016-8865619</strong> with your order number.</li>
                            <li>Your package is active once we confirm your payment. Your receipt is sent by email.</li>
                        </ol>
                        @if(!empty($trialDays))
                        <div style="color:#6b7280;font-size:13px;padding-top:6px;">Not ready to buy? Start the {{ $trialDays }}-day free trial from the same page.</div>
                        @endif
                    </td></tr>
                    <tr><td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;">
                        <div style="{{ $optionTitle }}">B. Activate with an activation code</div>
                        <div style="color:#4b5563;">For companies joining through a Training Provider.</div>
                        <ol style="margin:6px 0 0;padding-left:18px;color:#4b5563;">
                            <li>Open the <strong>I want to join SB Training Program</strong> tab.</li>
                            <li>Ask your Training Provider for your activation code.</li>
                            <li>Enter the code exactly as given (including the dashes) and press <strong>Activate</strong>. Your package runs for one year.</li>
                        </ol>
                    </td></tr>
                    <tr><td style="padding:14px 16px;">
                        <div style="{{ $optionTitle }}">C. Register as a Training Provider</div>
                        <div style="color:#4b5563;">For companies that deliver safety training to other companies.</div>
                        <ol style="margin:6px 0 0;padding-left:18px;color:#4b5563;">
                            <li>Open the <strong>Register as Training Provider</strong> tab.</li>
                            <li>Fill in your company details and upload your company registration certificate.</li>
                            <li>Our team verifies your application in 3 to 4 working days. After payment, your Training Provider dashboard opens.</li>
                        </ol>
                    </td></tr>
                </table>
            </td>
        </tr>
    </table>

    <div style="text-align:center;padding:26px 0 4px;">
        <a href="{{ $plansUrl }}" style="display:inline-block;background:#1f2933;color:#f2c94c;font-weight:bold;text-decoration:none;padding:13px 30px;border-radius:8px;">Go to Plans page</a>
        <div style="font-size:12px;color:#9ca3af;padding-top:8px;">You will be asked to sign in first.</div>
    </div>
@endsection

@section('footnote', 'Need help? WhatsApp us at 016-8865619. If you did not register this account, please contact us.')

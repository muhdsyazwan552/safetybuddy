@extends('emails.layouts.standard')

@php
    $row = 'padding:9px 0;border-bottom:1px solid #f0f0f0;';
    $btn = 'display:inline-block;font-weight:bold;text-decoration:none;padding:12px 24px;border-radius:8px;';
@endphp

@section('title', 'Welcome to Safety Buddy')
@section('subtitle', 'Contractor of '.$mainCompanyName)

@section('content')
    <p style="margin:0 0 16px;">Dear {{ $contractorName }},</p>

    <p style="margin:0 0 20px;">Welcome to Safety Buddy! <strong>{{ $mainCompanyName }}</strong> has registered your company as a contractor.
        You will use Safety Buddy to register your workers, keep their Safety Passport records and respond to safety findings on site.</p>

    <p style="margin:0 0 8px;font-weight:bold;">Your company details</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;">
        <tr><td style="{{ $row }}color:#6b7280;width:140px;">Company name</td><td style="{{ $row }}font-weight:bold;">{{ $contractorName }}</td></tr>
        @if(!empty($contractorCode))
        <tr><td style="{{ $row }}color:#6b7280;">Contractor code</td><td style="{{ $row }}">{{ $contractorCode }}</td></tr>
        @endif
        <tr><td style="{{ $row }}color:#6b7280;">Registered under</td><td style="{{ $row }}font-weight:bold;">{{ $mainCompanyName }}</td></tr>
        @if(!empty($contractorEmail))
        <tr><td style="{{ $row }}color:#6b7280;">Email</td><td style="{{ $row }}">{{ $contractorEmail }}</td></tr>
        @endif
        @if(!empty($contractorContact))
        <tr><td style="{{ $row }}color:#6b7280;">Contact</td><td style="{{ $row }}">{{ $contractorContact }}</td></tr>
        @endif
    </table>

    <p style="margin:0 0 8px;font-weight:bold;">Your links</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;">
        <tr>
            <td style="padding:12px 0;border-bottom:1px solid #f0f0f0;vertical-align:top;">
                <div style="font-weight:bold;">Leader page</div>
                <div style="color:#4b5563;padding:2px 0 10px;">For the company leader only: manage your team and machinery, acknowledge the Safety Passport rules, record attendance and respond to NC/CC. <strong>Please keep this link private.</strong></div>
                <a href="{{ $leaderUrl }}" style="{{ $btn }}background:#1f2933;color:#f2c94c;">Open Leader Page</a>
            </td>
        </tr>
        <tr>
            <td style="padding:16px 0 12px;vertical-align:top;">
                <div style="font-weight:bold;">Staff registration</div>
                <div style="color:#4b5563;padding:2px 0 10px;">Share this link with your workers so each of them can register their details and Safety Passport.</div>
                <a href="{{ $staffUrl }}" style="{{ $btn }}background:#f2c94c;color:#1f2933;">Register Staff</a>
            </td>
        </tr>
    </table>

    <p style="margin:0 0 8px;font-weight:bold;">Next steps</p>
    <ol style="margin:0;padding-left:20px;">
        <li>Open the <strong>Leader Page</strong> and acknowledge the Safety Passport rules. Your company remains <em>Inactive</em> until this is done.</li>
        <li>Share the <strong>Register Staff</strong> link with your workers.</li>
        <li>Each new worker stays <em>Pending</em> until {{ $mainCompanyName }}'s Supervisor and Manager approve them.</li>
    </ol>
@endsection

@section('footnote')
    For questions, please contact {{ $mainCompanyName }}{{ !empty($mainCompanyContact) ? ' at '.$mainCompanyContact : '' }}. If you did not expect this email, you may ignore it.
@endsection

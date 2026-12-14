@extends('emails.layouts.standard')

@php
    // The three working tiers (same wording as Employee.jsx). Role ids: 3 = Manager, 4 = Supervisor, 7 = Inspector.
    $tiers = [
        3 => ['tier' => '1st Tier', 'name' => 'Manager',
              'detail' => 'manage the company, projects and settings, approve contractors, and give the final approval for inspections, NC/CC and monthly reports'],
        4 => ['tier' => '2nd Tier', 'name' => 'Supervisor',
              'detail' => 'verify inspections, NC/CC responses and monthly reports before they go to the Manager for approval'],
        7 => ['tier' => '3rd Tier', 'name' => 'Inspector',
              'detail' => 'carry out inspections and toolbox talks, collect evidence on site and issue NC/CC'],
    ];
    $t = $tiers[$roleId] ?? ['tier' => null, 'name' => $roleName ?? 'Staff', 'detail' => null];
    $row = 'padding:9px 0;border-bottom:1px solid #f0f0f0;';
@endphp

@section('title', 'Welcome to Safety Buddy')
@section('subtitle', $companyName ?: 'Safety Management System')

@section('content')
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>

    <p style="margin:0 0 16px;">Welcome to Safety Buddy! <strong>{{ $companyName ?: 'Your company' }}</strong> has registered you as
        <strong>{{ $t['name'] }}</strong>@if($t['tier']) ({{ $t['tier'] }})@endif. Your account is ready and you can sign in today.</p>

    @if($t['detail'])
        <p style="margin:0 0 20px;">As {{ $t['name'] === 'Inspector' ? 'an' : 'a' }} {{ $t['name'] }}, you will {{ $t['detail'] }}.</p>
    @endif

    <p style="margin:0 0 8px;font-weight:bold;">Your account details</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;">
        <tr><td style="{{ $row }}color:#6b7280;width:140px;">Name</td><td style="{{ $row }}">{{ $name }}</td></tr>
        <tr><td style="{{ $row }}color:#6b7280;">Company</td><td style="{{ $row }}">{{ $companyName ?: '-' }}</td></tr>
        <tr><td style="{{ $row }}color:#6b7280;">Role</td><td style="{{ $row }}">{{ $t['name'] }}@if($t['tier']) &middot; {{ $t['tier'] }}@endif</td></tr>
        <tr><td style="{{ $row }}color:#6b7280;">Login email</td><td style="{{ $row }}font-weight:bold;">{{ $email }}</td></tr>
        <tr><td style="{{ $row }}color:#6b7280;">Password</td><td style="{{ $row }}font-weight:bold;font-family:Consolas,Menlo,monospace;font-size:15px;">{{ $password }}</td></tr>
    </table>

    <div style="text-align:center;padding:4px 0 20px;">
        <a href="{{ $loginUrl }}" style="display:inline-block;background:#f2c94c;color:#1f2933;font-weight:bold;text-decoration:none;padding:13px 30px;border-radius:8px;">Sign in to Safety Buddy</a>
        <div style="font-size:12px;color:#9ca3af;padding-top:8px;">{{ $loginUrl }}</div>
    </div>

    <p style="margin:0;">For your security, please change your password in <strong>Profile</strong> after your first sign in.</p>
@endsection

@section('footnote', 'Keep your password private. If you did not expect this email, please contact your company admin.')

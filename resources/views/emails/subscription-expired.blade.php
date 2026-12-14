@extends('emails.layouts.standard')

@section('title', 'Your Safety Buddy package has expired')

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">Your package has expired</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">The Safety Buddy package for <strong>{{ $companyName }}</strong> expired on <strong>{{ $endDate }}</strong>. Your team can no longer use Safety Buddy until it is renewed.</p>

    @include('emails.partials.details', ['details' => [
        'Company' => $companyName,
        'Package' => $packageName,
        'Expired on' => $endDate,
    ]])

    @include('emails.partials.notice', ['tone' => 'info', 'html' => 'Your projects, inspections and reports are <strong>not deleted</strong>. Everything is available again as soon as you renew.'])

    <p style="margin:0 0 8px;font-weight:bold;">How to renew</p>
    <ol style="margin:0 0 24px;padding-left:20px;color:#4b5563;">
        <li>Sign in and open the <strong>Plans</strong> page.</li>
        <li>Choose your package and place the order.</li>
        <li>Pay through WhatsApp at <strong>016-8865619</strong>. Your package is active again once we confirm payment.</li>
    </ol>

    @include('emails.partials.button', ['url' => $renewUrl, 'label' => 'Renew now'])
@endsection

@section('footnote', 'Need help? WhatsApp us at 016-8865619.')

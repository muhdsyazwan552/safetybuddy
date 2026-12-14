@extends('emails.layouts.standard')

@section('title', 'Your Safety Buddy package expires in '.$daysLeft.' '.($daysLeft == 1 ? 'day' : 'days'))

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">Your package expires {{ $daysLeft == 1 ? 'tomorrow' : 'in '.$daysLeft.' days' }}</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">The Safety Buddy package for <strong>{{ $companyName }}</strong> ends on <strong>{{ $endDate }}</strong>. Renew before then so your team can keep using Safety Buddy without a break.</p>

    @include('emails.partials.details', ['details' => [
        'Company' => $companyName,
        'Package' => $packageName,
        'Expiry date' => $endDate,
        'Days left' => $daysLeft.' '.($daysLeft == 1 ? 'day' : 'days'),
    ]])

    @include('emails.partials.notice', ['tone' => 'warning', 'html' => 'After the expiry date, your team <strong>cannot record inspections, toolbox talks or NC/CC</strong> until the package is renewed. Your existing records are not deleted.'])

    @include('emails.partials.button', ['url' => $renewUrl, 'label' => 'Renew my package'])
@endsection

@section('footnote', 'Need help renewing? WhatsApp us at 016-8865619.')

@extends('emails.layouts.standard')

@section('title', 'Your free trial ends '.($endsToday ? 'today' : 'on '.$endDate))

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">Your free trial ends {{ $endsToday ? 'today' : 'on '.$endDate }}</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">We hope <strong>{{ $companyName }}</strong> is enjoying Safety Buddy. Your free trial ends on <strong>{{ $endDate }}</strong>. Choose a package to keep your projects, inspections and reports going.</p>

    @if(!empty($usage))
    @include('emails.partials.details', ['heading' => 'During your trial', 'details' => $usage])
    @endif

    <p style="margin:0 0 8px;font-weight:bold;">Keep using Safety Buddy</p>
    <ol style="margin:0 0 24px;padding-left:20px;color:#4b5563;">
        <li><strong>Buy a plan</strong> on the Plans page and pay through WhatsApp at 016-8865619, or</li>
        <li><strong>Enter an activation code</strong> if you train with a Training Provider.</li>
    </ol>

    @include('emails.partials.button', ['url' => $plansUrl, 'label' => 'Choose a package'])
@endsection

@section('footnote', 'Everything you created during the trial is kept when you buy a package.')

@extends('emails.layouts.standard')

@section('title', 'Training Provider application received')

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">We have received your application</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">Thank you for applying to become a <strong>Training Provider</strong> on Safety Buddy. Our team is now checking your company details and registration certificate.</p>

    @include('emails.partials.details', ['heading' => 'Your application', 'details' => [
        'Company' => $companyName,
        'Registration no.' => $registrationNo,
        'Company owner' => $ownerName,
        'Submitted on' => $submittedAt,
        'Status' => 'Being verified',
    ]])

    <p style="margin:0 0 8px;font-weight:bold;">What happens next</p>
    <ol style="margin:0 0 24px;padding-left:20px;color:#4b5563;">
        <li style="padding-bottom:6px;"><strong>Verification</strong> takes 3 to 4 working days. We email you the result.</li>
        <li style="padding-bottom:6px;"><strong>Payment.</strong> Once approved, you receive your order number and pay through WhatsApp at 016-8865619.</li>
        <li><strong>Dashboard access.</strong> Your Training Provider dashboard opens as soon as we confirm payment.</li>
    </ol>

    @include('emails.partials.button', ['url' => $statusUrl, 'label' => 'Check application status'])
@endsection

@section('footnote', 'Need to correct something? Call or WhatsApp us at 016-8865619. You can submit a new application only if this one is rejected.')

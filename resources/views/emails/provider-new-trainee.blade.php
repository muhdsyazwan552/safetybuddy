@extends('emails.layouts.standard')

@section('title', 'New trainee: '.$traineeName)
@section('subtitle', 'Training Provider · '.$providerName)

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">A new company has joined under you</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;"><strong>{{ $traineeName }}</strong> has registered on Safety Buddy and is now linked to <strong>{{ $providerName }}</strong> as your trainee.</p>

    @include('emails.partials.details', ['heading' => 'Trainee details', 'details' => [
        'Company' => $traineeName,
        'Company code' => $traineeCode ?? null,
        'Contact person' => $contactName ?? null,
        'Email' => $traineeEmail,
        'Phone' => $traineePhone ?? null,
        'Joined via' => $joinedVia,
        'Joined on' => $joinedAt,
    ]])

    <p style="margin:0 0 8px;font-weight:bold;">Next steps for you</p>
    <ol style="margin:0 0 24px;padding-left:20px;color:#4b5563;">
        <li style="padding-bottom:6px;">Open the trainee's page and send them the <strong>payment guide</strong>.</li>
        <li style="padding-bottom:6px;">Once they pay you, give them an <strong>activation code</strong>.</li>
        <li>Send them the <strong>receipt</strong> after their package is active.</li>
    </ol>

    @include('emails.partials.button', ['url' => $traineeUrl, 'label' => 'Open trainee'])
@endsection

@section('footnote', 'You receive this email because this company used your reference code or registration link.')

@extends('emails.layouts.standard')

@section('title', 'Activation code used by '.$traineeName)
@section('subtitle', 'Training Provider · '.$providerName)

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">Your trainee is now active</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;"><strong>{{ $traineeName }}</strong> has used one of your activation codes. Their Safety Buddy package is now active.</p>

    @include('emails.partials.details', ['details' => [
        'Trainee' => $traineeName,
        'Activation code' => $code,
        'Package' => $packageName,
        'Active from' => $startDate,
        'Active until' => $endDate,
        'Codes left' => $codesLeft !== null ? $codesLeft.' available' : null,
    ]])

    @if(isset($codesLeft) && $codesLeft <= 2)
        @include('emails.partials.notice', ['tone' => 'warning', 'html' => 'You have <strong>'.e($codesLeft).' activation '.($codesLeft == 1 ? 'code' : 'codes').'</strong> left. Buy more under <strong>Purchase</strong> so new trainees are not kept waiting.'])
    @endif

    <p style="margin:0 0 24px;color:#4b5563;">Next step: send <strong>{{ $traineeName }}</strong> their receipt from the trainee's page.</p>

    @include('emails.partials.button', ['url' => $traineeUrl, 'label' => 'Send receipt'])
@endsection

@extends('emails.layouts.standard')

@section('title', 'Incident reported: '.$incidentType.' at '.$projectName)

@section('content')
    @include('emails.partials.notice', ['tone' => 'danger', 'html' => '<strong style="font-size:16px;">Incident reported</strong><br>'.e($incidentType).' &middot; '.e($projectName)])

    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">An incident has been reported for <strong>{{ $companyName }}</strong>. Please review it and take the necessary action.</p>

    @include('emails.partials.details', ['heading' => 'Incident details', 'details' => [
        'Incident type' => $incidentType,
        'Injury' => $injury ?? null,
        'Date and time' => $occurredAt,
        'Project' => $projectName,
        'Location' => $location ?? null,
        'Contractor' => $contractorName ?? null,
        'Reported by' => $reportedBy,
        'Lost time (LTI)' => $lti ?? null,
    ]])

    <p style="margin:0 0 8px;font-weight:bold;">What happened</p>
    <p style="margin:0 0 16px;color:#4b5563;">{!! nl2br(e($description)) !!}</p>

    @if(!empty($immediateAction))
    <p style="margin:0 0 8px;font-weight:bold;">Immediate action taken</p>
    <p style="margin:0 0 24px;color:#4b5563;">{!! nl2br(e($immediateAction)) !!}</p>
    @endif

    @include('emails.partials.button', ['url' => $incidentUrl, 'label' => 'Review incident', 'dark' => true])
@endsection

@section('footnote', 'You receive this email because you are a Supervisor or Manager for this company.')

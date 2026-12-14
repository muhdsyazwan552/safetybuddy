@php($caseLabel = $caseType === 'NC' ? 'Non-Conformance (NC)' : 'Client Complaint (CC)')
@extends('emails.layouts.standard')

@section('title', $contractorName.' responded to '.$caseNo)

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">A contractor has responded</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;"><strong>{{ $contractorName }}</strong> has responded to <strong>{{ $caseNo }}</strong>. Please review the response and close the case, or return it if more action is needed.</p>

    @include('emails.partials.details', ['heading' => 'Case details', 'details' => [
        'Case no.' => $caseNo,
        'Type' => $caseLabel,
        'Contractor' => $contractorName,
        'Project' => $projectName,
        'Issued on' => $issuedAt,
        'Responded on' => $respondedAt,
        'Photos attached' => isset($photoCount) ? (string) $photoCount : null,
    ]])

    <p style="margin:0 0 8px;font-weight:bold;">Original finding</p>
    <p style="margin:0 0 16px;color:#4b5563;">{!! nl2br(e($finding)) !!}</p>

    <p style="margin:0 0 8px;font-weight:bold;">Contractor's response</p>
    @include('emails.partials.notice', ['tone' => 'info', 'html' => nl2br(e($response))])

    @include('emails.partials.button', ['url' => $caseUrl, 'label' => 'Review response'])
@endsection

@php($caseLabel = $caseType === 'NC' ? 'Non-Conformance (NC)' : 'Client Complaint (CC)')
@extends('emails.layouts.standard')

@section('title', 'New '.$caseNo.' - action needed')
@section('subtitle', 'Contractor of '.$mainCompanyName)

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">New {{ $caseLabel }} for your company</h1>
    <p style="margin:0 0 16px;">Dear {{ $contractorName }},</p>
    <p style="margin:0 0 20px;color:#4b5563;"><strong>{{ $mainCompanyName }}</strong> has raised a {{ $caseLabel }} against your company during a site inspection. Please respond with the action you have taken.</p>

    @include('emails.partials.details', ['heading' => 'Case details', 'details' => [
        'Case no.' => $caseNo,
        'Type' => $caseLabel,
        'Project' => $projectName,
        'Location' => $location ?? null,
        'Issued on' => $issuedAt,
        'Issued by' => $issuedBy ?? null,
        'Respond by' => $dueDate ?? null,
    ]])

    <p style="margin:0 0 8px;font-weight:bold;">Finding</p>
    @include('emails.partials.notice', ['tone' => 'danger', 'html' => nl2br(e($finding))])

    <p style="margin:0 0 8px;font-weight:bold;">How to respond</p>
    <ol style="margin:0 0 24px;padding-left:20px;color:#4b5563;">
        <li>Open your <strong>Leader page</strong> and find this case under NC / CC.</li>
        <li>Describe the corrective action and upload photos as proof.</li>
        <li>Submit. {{ $mainCompanyName }} reviews your response and closes the case, or returns it if more is needed.</li>
    </ol>

    @include('emails.partials.button', ['url' => $caseUrl, 'label' => 'Respond to this case', 'dark' => true, 'hint' => 'Only the company leader can respond. Keep this link private.'])
@endsection

@section('footnote', 'For questions about this case, contact '.$mainCompanyName.'.')

@extends('pdf.inspection-report-layout')
@section('brand')
<span class="company-name">{{ $company }}</span>
@endsection
@section('heading', strtoupper($docTitle))
@section('body')
@php
    // inprogress = the Supervisor has reviewed it, closed = the Manager has approved it
    $status = str_replace(' ', '', strtolower((string) $i->status));
    $hasLti = $i->lti_worker_count || $i->lti_days_lost;
@endphp
<h2>Status</h2>
<table class="details">
    <tr><th>Supervisor Approval</th><td>{{ in_array($status, ['inprogress', 'closed'], true) ? 'Approved' : 'Pending' }}</td></tr>
    <tr><th>Manager Approval</th><td>{{ $status === 'closed' ? 'Approved' : 'Pending' }}</td></tr>
</table>

<h2>Project Details</h2>
<table class="details">
    <tr><th>Project Name</th><td>{{ $i->project?->name ?: '—' }}</td></tr>
    <tr><th>Incident Date &amp; Time</th><td>{{ $i->incident_date?->format('d M Y, H:i') ?: '—' }}</td></tr>
    <tr><th>Subcontractor</th><td>{{ $i->subcontractor?->name ?: '—' }}</td></tr>
    <tr><th>Reported By</th><td>{{ $i->reportedBy?->name ?: '—' }}</td></tr>
    <tr><th>Responsible Person</th><td>{{ $i->responsibleBy?->name ?: '—' }}</td></tr>
</table>

<h2>Incident Details</h2>
<table class="grid finding">
    <colgroup><col style="width:29%"><col style="width:35%"><col style="width:36%"></colgroup>
    <tr><th>Reference No</th><td>{{ $refNo }}</td><th class="center">PHOTOS</th></tr>
    <tr>
        <th>Incident Type</th><td>{{ $i->incidentType?->name ?: '—' }}</td>
        <td rowspan="{{ $hasLti ? 5 : 3 }}" class="finding-photos{{ count($attachments) === 1 ? ' finding-photos-single' : '' }}">
            @forelse($attachments as $photo)<img src="{{ $photo }}" alt="Incident photo">@empty — @endforelse
        </td>
    </tr>
    <tr><th>Injury Type / Body Part</th><td>{{ $i->injuryType?->name ?: '—' }} / {{ $i->body_part ?: '—' }}</td></tr>
    <tr><th>Location</th><td>{{ $i->location ?: '—' }}</td></tr>
    @if($hasLti)
    <tr><th>LTI Workers / Days Lost</th><td>{{ (int) $i->lti_worker_count }} / {{ (int) $i->lti_days_lost }}</td></tr>
    <tr><th>Man-hours Lost</th><td>{{ (int) ($i->manhours_lost ?: $i->lti_man_hours_lost) }}</td></tr>
    @endif
    <tr><th>Description</th><td colspan="2" class="description">{{ $i->incident_description ?: '—' }}</td></tr>
</table>

@if($i->involvedStaff->count())
<h2>Persons Involved</h2>
<table class="grid">
    <thead><tr><th style="width:8%">#</th><th>Name</th><th style="width:36%">Role</th></tr></thead>
    <tbody>
    @foreach($i->involvedStaff as $n => $p)<tr><td>{{ $n + 1 }}</td><td>{{ $p->name }}</td><td>{{ $p->role ?: '—' }}</td></tr>@endforeach
    </tbody>
</table>
@endif

<h2>Cause &amp; Corrective Action</h2>
<table class="grid finding">
    <colgroup><col style="width:29%"><col style="width:71%"></colgroup>
    <tr><th style="width:29%">Item</th><td style="width:71%">Details</td></tr>
    <tr><th>Immediate Cause</th><td class="description">{{ $i->immediate_cause ?: '—' }}</td></tr>
    <tr><th>Underlying Cause</th><td class="description">{{ $i->underlying_cause ?: '—' }}</td></tr>
    <tr><th>Immediate Action</th><td class="description">{{ $i->immediate_action ?: '—' }}</td></tr>
    <tr><th>Corrective Action</th><td class="description">{{ $i->corrective ?: '—' }}</td></tr>
</table>

@if($i->responses->count())
<h2>Review Log</h2>
<table class="grid">
    <thead><tr><th style="width:20%">When</th><th style="width:22%">By</th><th style="width:14%">Action</th><th>Message</th></tr></thead>
    <tbody>
    @foreach($i->responses as $r)
    <tr><td>{{ $r->created_at?->format('d M Y, H:i') }}</td><td>{{ $r->staff_name }}@if($r->role_label)<br><span class="note">{{ $r->role_label }}</span>@endif</td><td>{{ ucfirst($r->type) }}</td><td class="description">{{ $r->message ?: '—' }}</td></tr>
    @endforeach
    </tbody>
</table>
@endif
@endsection

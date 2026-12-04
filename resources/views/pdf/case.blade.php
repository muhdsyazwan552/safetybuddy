@extends('pdf.inspection-report-layout')
@section('brand')
<span class="company-name">{{ $company }}</span>
@endsection
@section('heading', strtoupper($title))
@section('body')
@php
    $i = $c['inspection'];
    $day = fn ($value) => $value ? \Illuminate\Support\Carbon::parse($value)->format('d M Y') : '—';
    // [label, colour]
    $case = $c['state'] === 'closed' ? ['CLOSED', '#047857'] : ['OPEN', $c['state'] === 'responded' ? '#b45309' : '#b91c1c'];
    $inspectionState = [
        'verified' => ['VERIFIED', '#b45309'],
        'approved' => ['APPROVED', '#047857'],
        'rejected' => ['REJECTED', '#b91c1c'],
    ][$inspectionStatus] ?? ['PENDING VERIFICATION', '#b45309'];
    $photoClass = fn ($list) => 'finding-photos' . (count($list) === 1 ? ' finding-photos-single' : '');
@endphp
<h2>Status</h2>
<table class="details">
    <tr><th>Case Status</th><td><strong style="color: {{ $case[1] }}">{{ $case[0] }}</strong></td></tr>
    <tr><th>Inspection Status</th><td><strong style="color: {{ $inspectionState[1] }}">{{ $inspectionState[0] }}</strong></td></tr>
</table>

<h2>Project Details</h2>
<table class="details">
    <tr><th>Project Name</th><td>{{ $i['project'] ?: '—' }}</td></tr>
    <tr><th>Inspection Date</th><td>{{ $day($i['inspection_date']) }}</td></tr>
    <tr><th>Inspector</th><td>{{ $i['inspector'] ?: '—' }}</td></tr>
    <tr><th>Date Opened</th><td>{{ $day($c['date_open']) }}</td></tr>
    <tr><th>Date Closed</th><td>{{ $day($c['state'] === 'closed' ? $c['date_close'] : null) }}</td></tr>
</table>

<h2>Inspection Finding</h2>
<table class="grid finding">
    <colgroup><col style="width:29%"><col style="width:35%"><col style="width:36%"></colgroup>
    <tr><th>Reference No</th><td>{{ $refNo }}</td><th class="center">PHOTOS</th></tr>
    <tr>
        <th>Inspection Item</th><td>{{ $i['topic'] ?: '—' }}</td>
        <td rowspan="4" class="{{ $photoClass($photos) }}">
            @forelse($photos as $photo)<img src="{{ $photo }}" alt="Finding photo">@empty — @endforelse
        </td>
    </tr>
    <tr><th>Subcontractor</th><td>{{ $i['subcon'] ?: '—' }}</td></tr>
    <tr><th>Location</th><td>{{ $i['location'] ?: '—' }}</td></tr>
    <tr><th>Evaluation</th><td>{{ $evaluationLabel }}</td></tr>
    <tr><th>Finding Description</th><td colspan="2" class="description">{{ $i['description'] ?: '—' }}</td></tr>
</table>

<h2>Corrective Action</h2>
<table class="grid finding">
    <colgroup><col style="width:29%"><col style="width:35%"><col style="width:36%"></colgroup>
    <tr><th>Responded By</th><td>{{ $c['responded_by'] ?: '—' }}</td><th class="center">PHOTOS</th></tr>
    <tr>
        <th>Responded On</th><td>{{ $day($c['responded_at']) }}</td>
        <td class="finding-photos">
            @forelse($replyPhotos as $photo)<img src="{{ $photo }}" alt="Corrective action photo">@empty — @endforelse
        </td>
    </tr>
    <tr><th>Subcontractor Response</th><td colspan="2" class="description">{{ $c['subcon_response'] ?: 'No response recorded.' }}</td></tr>
    @if($c['return_reason'])<tr><th>Returned for Action</th><td colspan="2" class="description">{{ $c['return_reason'] }}</td></tr>@endif
    @if($c['comment'])<tr><th>Reviewer Comment</th><td colspan="2" class="description">{{ $c['comment'] }}</td></tr>@endif
</table>
@endsection

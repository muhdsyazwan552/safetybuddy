@extends('pdf.inspection-report-layout')
@section('heading', 'MAN-HOUR REPORT')
@section('signatures')
@endsection
@section('styles')
    .manhour-chart img { display: block; width: 100%; }
    .manhour-day { margin-bottom: 8pt; }
    .manhour-day .day-summary th { background: #fef3c7; color: #422006; border-color: #cbd5e1; }
    .manhour-value { text-align: right; }
@endsection
@section('body')
@php($n = fn ($value) => rtrim(rtrim(number_format($value, 2), '0'), '.'))

<h2>Summary</h2>
<table class="details keep-together">
    @foreach($filters as $label => $value)
        <tr><th>{{ $label }}</th><td>{{ $value }}</td></tr>
    @endforeach
    <tr><th>Days with records</th><td>{{ count($days) }}</td></tr>
    <tr><th>Entries</th><td>{{ $total['entries'] }}</td></tr>
    <tr><th>Total workers (sum of daily)</th><td>{{ $total['workers'] }}</td></tr>
    <tr><th>Total man-hours</th><td>{{ $n($total['manhours']) }} h</td></tr>
</table>

@foreach($yearlyCharts as $year => $chart)
    <div class="chart manhour-chart">
        <img src="{{ $chart }}" alt="Monthly man-hours for {{ $year }}">
    </div>
@endforeach

@foreach(['Project' => $byProject, 'Subcontractor' => $bySubcon] as $label => $groups)
    <h2>By {{ strtolower($label) }}</h2>
    <table class="grid">
        <thead><tr>
            <th style="width:46%">{{ $label }}</th>
            <th class="manhour-value">Entries</th><th class="manhour-value">Workers</th><th class="manhour-value">Man-hours</th>
        </tr></thead>
        <tbody>
            @foreach($groups as $row)
                <tr><td>{{ $row['name'] }}</td><td class="manhour-value">{{ $row['entries'] }}</td><td class="manhour-value">{{ $row['workers'] }}</td><td class="manhour-value">{{ $n($row['manhours']) }}</td></tr>
            @endforeach
            <tr><th class="highlight">Total</th><th class="highlight manhour-value">{{ $total['entries'] }}</th><th class="highlight manhour-value">{{ $total['workers'] }}</th><th class="highlight manhour-value">{{ $n($total['manhours']) }}</th></tr>
        </tbody>
    </table>
@endforeach

<h2>By day</h2>
@forelse($days as $day)
    <table class="grid manhour-day">
        <thead>
            <tr class="day-summary"><th colspan="5">{{ \Carbon\Carbon::parse($day['date'])->format('l, d M Y') }} &middot; {{ $day['workers'] }} workers &middot; {{ $n($day['manhours']) }} h</th></tr>
            <tr><th>Project</th><th>Subcontractor</th><th class="manhour-value">Workers</th><th class="manhour-value">Hrs/worker</th><th class="manhour-value">Man-hours</th></tr>
        </thead>
        <tbody>
            @foreach($day['rows'] as $row)
                <tr><td>{{ $row['project'] }}</td><td>{{ $row['subcon'] }}</td><td class="manhour-value">{{ $row['workers'] }}</td><td class="manhour-value">{{ $n($row['hours']) }}</td><td class="manhour-value">{{ $n($row['manhours']) }}</td></tr>
            @endforeach
        </tbody>
    </table>
@empty
    <p class="note">No man-hour records match these filters.</p>
@endforelse
@endsection

{{-- Highlighted box. Pass $tone (warning | danger | info) and $slot-like $text (HTML allowed via $html) . --}}
@php
    $tones = ['warning' => ['#fdf7e3', '#f2c94c'], 'danger' => ['#fef2f2', '#dc2626'], 'info' => ['#f0f9ff', '#0284c7'], 'success' => ['#f0fdf4', '#16a34a']];
    [$bg, $bar] = $tones[$tone ?? 'warning'];
@endphp
<div style="margin:0 0 20px;padding:12px 14px;background:{{ $bg }};border-left:4px solid {{ $bar }};">{!! $html !!}</div>

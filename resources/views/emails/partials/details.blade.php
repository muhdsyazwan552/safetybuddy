{{-- Label / value rows. Pass $details = ['Label' => 'value', ...]; empty values are skipped. Optional $heading. --}}
@if(!empty($heading))<p style="margin:0 0 8px;font-weight:bold;">{{ $heading }}</p>@endif
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;">
    @foreach(array_filter($details, fn ($v) => $v !== null && $v !== '') as $label => $value)
    <tr>
        <td style="padding:9px 0;border-bottom:1px solid #f0f0f0;color:#6b7280;width:150px;vertical-align:top;">{{ $label }}</td>
        <td style="padding:9px 0;border-bottom:1px solid #f0f0f0;font-weight:bold;">{{ $value }}</td>
    </tr>
    @endforeach
</table>

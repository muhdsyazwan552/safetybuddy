{{-- Brand band shared by the Training Provider emails. The logo travels inside the email;
     the PDF receipt has no $message, so it reads the same file directly. --}}
@php
    $logoFile = public_path('images/email-logo.png');
    $logo = isset($message) ? $message->embed($logoFile) : 'data:image/png;base64,'.base64_encode(file_get_contents($logoFile));
@endphp
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#1f2933" style="border-collapse:collapse;background:#1f2933;">
    <tr>
        <td width="64" style="padding:18px 0 18px 28px;vertical-align:middle;"><img src="{{ $logo }}" alt="Safety Buddy CMERI" width="64" height="64" style="display:block;border:0;"></td>
        <td style="padding:18px 28px 18px 14px;vertical-align:middle;">
            <div style="color:#f2c94c;font-size:18px;font-weight:bold;letter-spacing:2px;">SAFETY BUDDY</div>
            <div style="color:#d1d5db;font-size:12px;padding-top:3px;">Training with {{ $provider['name'] }}</div>
        </td>
    </tr>
</table>
<div style="height:4px;line-height:4px;font-size:0;background:#f2c94c;">&nbsp;</div>

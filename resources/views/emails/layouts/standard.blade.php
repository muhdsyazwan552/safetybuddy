{{-- Standard Safety Buddy email: logo header, white body, sign-off and footer.
     Child templates fill: title, subtitle (optional), content. --}}
@php
    $logoFile = public_path('images/email-logo.png');
    $logo = isset($message) ? $message->embed($logoFile) : 'data:image/png;base64,'.base64_encode(file_get_contents($logoFile));
@endphp
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>@yield('title')</title>
</head>
<body style="margin:0;padding:24px 12px;background:#f4f4f0;font-family:Arial,Helvetica,sans-serif;color:#1f2933;font-size:14px;line-height:1.6;">
<div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;">

    {{-- Header --}}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#1f2933" style="border-collapse:collapse;background:#1f2933;">
        <tr>
            <td width="64" style="padding:18px 0 18px 28px;vertical-align:middle;"><img src="{{ $logo }}" alt="Safety Buddy" width="64" height="64" style="display:block;border:0;"></td>
            <td style="padding:18px 28px 18px 14px;vertical-align:middle;">
                <div style="color:#f2c94c;font-size:18px;font-weight:bold;letter-spacing:2px;">SAFETY BUDDY</div>
                @hasSection('subtitle')<div style="color:#d1d5db;font-size:12px;padding-top:3px;">@yield('subtitle')</div>@endif
            </td>
        </tr>
    </table>
    <div style="height:4px;line-height:4px;font-size:0;background:#f2c94c;">&nbsp;</div>

    {{-- Body --}}
    <div style="padding:28px;">
        @yield('content')

        <p style="margin:28px 0 0;">Regards,<br><strong>Safety Buddy Team</strong></p>
    </div>

    {{-- Footer --}}
    <div style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:16px 28px;font-size:12px;line-height:1.5;color:#9ca3af;text-align:center;">
        @hasSection('footnote')<div style="padding-bottom:6px;">@yield('footnote')</div>@endif
        This is an automated email from Safety Buddy. Please do not reply to this email.<br>
        &copy; {{ date('Y') }} Safety Buddy. All rights reserved.
    </div>
</div>
</body>
</html>

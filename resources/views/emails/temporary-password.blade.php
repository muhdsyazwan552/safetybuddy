<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Your Safety Buddy temporary password</title>
</head>
<body style="margin:0;padding:24px;background:#f4f4f0;font-family:Arial,Helvetica,sans-serif;color:#111827;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;">
    <tr><td style="background:#0f172a;padding:20px 28px;color:#facc15;font-size:18px;font-weight:bold;letter-spacing:1px;">SAFETY BUDDY</td></tr>
    <tr><td style="height:4px;background:#facc15;"></td></tr>
    <tr><td style="padding:28px;">
        <p style="margin:0 0 12px;font-size:16px;">Hi {{ $name }},</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:22px;color:#374151;">Use this password to sign in. It replaces your old password, and you can change it later in Settings if you wish.</p>
        <p style="margin:0 0 20px;padding:14px 18px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;font-family:Consolas,monospace;font-size:20px;font-weight:bold;">{{ $password }}</p>
        <p style="margin:0 0 24px;font-size:14px;color:#374151;">Sign in with it within {{ $minutes }} minutes, or it expires.</p>
        <p style="margin:0 0 24px;text-align:center;">
            <a href="{{ $loginUrl }}" style="display:inline-block;background:#facc15;color:#111827;font-weight:bold;font-size:14px;text-decoration:none;padding:12px 28px;border-radius:999px;">Sign in to Safety Buddy</a>
        </p>
        <p style="margin:0;font-size:12px;line-height:18px;color:#6b7280;">If you did not ask for this, ignore this email. Your current password still works.</p>
    </td></tr>
</table>
</body>
</html>

{{-- Centred button. Pass $url, $label; optional $dark (bool), $hint (small text under it; defaults to the URL). --}}
<div style="text-align:center;padding:4px 0 8px;">
    <a href="{{ $url }}" style="display:inline-block;{{ !empty($dark) ? 'background:#1f2933;color:#f2c94c;' : 'background:#f2c94c;color:#1f2933;' }}font-weight:bold;text-decoration:none;padding:13px 30px;border-radius:8px;">{{ $label }}</a>
    <div style="font-size:12px;color:#9ca3af;padding-top:8px;">{{ $hint ?? $url }}</div>
</div>

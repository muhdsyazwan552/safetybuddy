@extends('emails.layouts.standard')

@section('title', $total.' '.($total == 1 ? 'item is' : 'items are').' waiting for your '.($action === 'verify' ? 'verification' : 'approval'))

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">{{ $total }} {{ $total == 1 ? 'item is' : 'items are' }} waiting for you</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">Here is your daily summary for <strong>{{ $companyName }}</strong>. As the <strong>{{ $roleName }}</strong>, these records need you to <strong>{{ $action }}</strong> them{{ $action === 'verify' ? ' before they go to the Manager' : ' before they are final' }}.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #e5e7eb;margin-bottom:20px;">
        @foreach($items as $item)
        <tr>
            <td style="padding:12px 16px;{{ $loop->last ? '' : 'border-bottom:1px solid #e5e7eb;' }}">
                <div style="font-weight:bold;">{{ $item['label'] }}</div>
                @if(!empty($item['oldest']))<div style="font-size:12px;color:#9ca3af;">Oldest waiting since {{ $item['oldest'] }}</div>@endif
            </td>
            <td width="60" style="padding:12px 0;text-align:center;{{ $loop->last ? '' : 'border-bottom:1px solid #e5e7eb;' }}">
                <span style="display:inline-block;min-width:28px;padding:4px 8px;border-radius:14px;background:#f2c94c;font-weight:bold;">{{ $item['count'] }}</span>
            </td>
            <td width="80" style="padding:12px 16px 12px 0;text-align:right;{{ $loop->last ? '' : 'border-bottom:1px solid #e5e7eb;' }}">
                <a href="{{ $item['url'] }}" style="color:#a16207;font-weight:bold;text-decoration:none;">Open &rsaquo;</a>
            </td>
        </tr>
        @endforeach
    </table>

    @if(!empty($overdue))
        @include('emails.partials.notice', ['tone' => 'warning', 'html' => '<strong>'.e($overdue).'</strong> of these have been waiting for more than 3 days.'])
    @endif

    @include('emails.partials.button', ['url' => $reviewUrl, 'label' => 'Open review portal'])
@endsection

@section('footnote', 'You receive this summary once a day only when something is waiting for you.')

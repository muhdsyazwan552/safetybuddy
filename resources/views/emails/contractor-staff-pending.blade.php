@extends('emails.layouts.standard')

@section('title', $total.' contractor '.($total == 1 ? 'worker' : 'workers').' waiting for approval')

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">New contractor workers to approve</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">New workers have registered through your contractors' staff links. Each worker stays <strong>Pending</strong> until both the Supervisor and the Manager approve them.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #f0e2ae;margin-bottom:20px;">
        <tr><td bgcolor="#fdf7e3" style="background:#fdf7e3;padding:16px;text-align:center;">
            <div style="color:#6b7280;font-size:12px;">Workers waiting for approval</div>
            <div style="font-size:34px;font-weight:bold;line-height:1.2;">{{ $total }}</div>
        </td></tr>
    </table>

    <p style="margin:0 0 24px;color:#4b5563;">Please check each worker's details and Safety Passport before approving. Workers cannot be assigned to site until they are approved.</p>

    @include('emails.partials.button', ['url' => $reviewUrl, 'label' => 'Review workers'])
@endsection

@section('footnote', 'You receive this summary once a day only when workers are waiting for approval.')

@extends('emails.layouts.standard')

@section('title', 'Your Safety Buddy password was changed')

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">Your password was changed</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">The password for your Safety Buddy account was changed. If you did this, you do not need to do anything.</p>

    @include('emails.partials.details', ['details' => [
        'Account' => $email,
        'Changed on' => $changedAt,
        'How' => $method,
        'Device' => $device ?? null,
    ]])

    @include('emails.partials.notice', ['tone' => 'danger', 'html' => '<strong>Did not change your password?</strong> Reset it now with <em>Forgot password</em> on the login page, then tell your company admin.'])

    @include('emails.partials.button', ['url' => $forgotUrl, 'label' => 'Reset my password', 'dark' => true])
@endsection

@section('footnote', 'Safety Buddy will never ask for your password by email, phone or WhatsApp.')

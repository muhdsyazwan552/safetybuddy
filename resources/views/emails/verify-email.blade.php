@extends('emails.layouts.standard')

@section('title', 'Verify your email address')

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">Verify your email address</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">Thank you for registering <strong>{{ $companyName }}</strong> with Safety Buddy. Please confirm that this is your email address by pressing the button below.</p>

    @include('emails.partials.button', ['url' => $verifyUrl, 'label' => 'Verify email address', 'hint' => 'This link expires in '.$expiresMinutes.' minutes.'])

    <p style="margin:20px 0 0;color:#4b5563;font-size:13px;">If the button does not work, copy and paste this link into your browser:<br>
        <a href="{{ $verifyUrl }}" style="color:#a16207;word-break:break-all;">{{ $verifyUrl }}</a></p>
@endsection

@section('footnote', 'If you did not create a Safety Buddy account, no further action is needed.')

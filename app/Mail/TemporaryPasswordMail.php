<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class TemporaryPasswordMail extends Mailable
{
    public function __construct(
        public string $name,
        public string $password,
        public int $minutes,
        public string $loginUrl,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Your Safety Buddy temporary password');
    }

    public function content(): Content
    {
        return new Content(view: 'emails.temporary-password');
    }
}

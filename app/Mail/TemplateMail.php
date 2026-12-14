<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** One email built from a template in resources/views/emails (the standard layout). Send it with App\Support\SystemMail. */
class TemplateMail extends Mailable
{
    public function __construct(
        public string $subjectLine,
        public string $template,
        public array $data = [],
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->subjectLine);
    }

    public function content(): Content
    {
        return new Content(view: 'emails.'.$this->template, with: $this->data);
    }
}

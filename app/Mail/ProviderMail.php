<?php

namespace App\Mail;

use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** Payment guide or receipt from a Training Provider. Sent from our mailbox, replies go to the provider. */
class ProviderMail extends Mailable
{
    public function __construct(public string $type, public array $data)
    {
    }

    public function envelope(): Envelope
    {
        $provider = $this->data['provider'];

        return new Envelope(
            from: new Address(config('mail.from.address'), $provider['name'].' via Safety Buddy'),
            replyTo: $provider['email'] ? [new Address($provider['email'], $provider['name'])] : [],
            subject: $this->type === 'receipt'
                ? "Receipt {$this->data['receiptNo']} - {$provider['name']}"
                : "Registration successful - next steps for {$this->data['customer']['name']}",
        );
    }

    public function content(): Content
    {
        return new Content(view: 'emails.provider-'.$this->type, with: $this->data);
    }

    public function attachments(): array
    {
        if ($this->type !== 'receipt') {
            return [];
        }

        return [Attachment::fromData(
            fn () => Pdf::loadView('emails.provider-receipt', $this->data)->setPaper('a4')->output(),
            str_replace('/', '-', $this->data['receiptNo']).'.pdf',
        )->withMime('application/pdf')];
    }
}

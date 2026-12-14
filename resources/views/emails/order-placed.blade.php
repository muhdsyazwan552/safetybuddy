@extends('emails.layouts.standard')

@section('title', 'Order received - '.$orderNo)

@section('content')
    <h1 style="margin:0 0 8px;font-size:22px;">We have received your order</h1>
    <p style="margin:0 0 16px;">Dear {{ $name }},</p>
    <p style="margin:0 0 20px;color:#4b5563;">Thank you for your order. It is now <strong>waiting for payment</strong>. Please complete the payment so we can activate it for you.</p>

    @include('emails.partials.details', ['heading' => 'Order summary', 'details' => [
        'Order number' => $orderNo,
        'Item' => $item,
        'Quantity' => $quantity ?? null,
        'Amount' => $amount,
        'Ordered on' => $orderedAt,
    ]])

    <p style="margin:0 0 8px;font-weight:bold;">How to pay</p>
    <ol style="margin:0 0 24px;padding-left:20px;color:#4b5563;">
        <li style="padding-bottom:6px;">WhatsApp us at <strong>016-8865619</strong> with your order number <strong>{{ $orderNo }}</strong>. You can also tap the WhatsApp button on your order in Safety Buddy.</li>
        <li style="padding-bottom:6px;">Make the payment using the details we send you, then send us your payment proof.</li>
        <li>Once we confirm your payment, we email you a receipt and your order is activated.</li>
    </ol>

    @include('emails.partials.button', ['url' => $orderUrl, 'label' => 'View my order'])
@endsection

@section('footnote', 'Only pay to the details given by Safety Buddy at 016-8865619. If you did not place this order, please contact us.')

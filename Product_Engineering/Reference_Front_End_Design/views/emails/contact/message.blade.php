<x-mail::message>
# New contact message

**From:** {{ $contactMessage->name }} ({{ $contactMessage->email }})<br>
**Topic:** {{ $contactMessage->topicLabel() }}<br>
**Sent:** {{ $contactMessage->created_at?->toDayDateTimeString() }} UTC

<x-mail::panel>
{!! nl2br(e($contactMessage->message)) !!}
</x-mail::panel>

Reply to this email to answer {{ $contactMessage->name }} directly.

{{ config('app.name') }}
</x-mail::message>

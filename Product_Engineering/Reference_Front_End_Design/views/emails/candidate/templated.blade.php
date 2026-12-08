<p style="font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.5; color: #111;">
{!! nl2br(e($body)) !!}
</p>
@if ($calendarLink)
<p style="font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.5;">
<a href="{{ $calendarLink }}" style="color: #111;">Add to Google Calendar</a>
</p>
@endif

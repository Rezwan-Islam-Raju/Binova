<x-mail::message>
Hello {{ $interviewerName }},

@if ($kind === 'scheduled')
You're on the interview panel for **{{ $details['candidate_name'] }}**, who applied for **{{ $details['job_title'] }}** at {{ $details['company_name'] }}.
@elseif ($kind === 'updated')
The interview with **{{ $details['candidate_name'] }}** for **{{ $details['job_title'] }}** has changed. Here are the latest details.
@elseif ($kind === 'reminder')
The interview with **{{ $details['candidate_name'] }}** for **{{ $details['job_title'] }}** is coming up. Here are the details again.
@elseif ($kind === 'cancelled')
The interview with **{{ $details['candidate_name'] }}** for **{{ $details['job_title'] }}** on {{ $details['scheduled_at'] }} has been cancelled. You don't need to attend.
@else
You're no longer on the panel for the interview with **{{ $details['candidate_name'] }}** for **{{ $details['job_title'] }}**. You don't need to attend.
@endif

@if (in_array($kind, ['scheduled', 'updated', 'reminder'], true))
**When:** {{ $details['scheduled_at'] }}<br>
**Type:** {{ $details['interview_type'] }}<br>
@if ($details['meeting_link'] !== '—')
**Link:** {{ $details['meeting_link'] }}<br>
@endif
@if ($details['location'] !== '—')
**Where:** {{ $details['location'] }}<br>
@endif
**Panel:** {{ $details['interviewers'] }}

@if ($notes)
**Notes:** {{ $notes }}
@endif

@if ($joinUrl)
<x-mail::button :url="$joinUrl">
Join the meeting
</x-mail::button>
@endif

@if ($calendarLink)
[Add to Google Calendar]({{ $calendarLink }}) · or open the attached interview.ics
@endif
@endif

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>

<x-mail::message>
# {{ $trial ? 'Your free trial' : 'Your plan' }} {{ $daysLeft === 0 ? 'ends today' : ($daysLeft === 1 ? 'ends tomorrow' : "ends in {$daysLeft} days") }}

Hello {{ $ownerName }},

@if ($trial)
The HireJudge free trial for {{ $companyName }} ends on **{{ $endsOn }}**. Choose a paid plan to keep hiring without a break. Your jobs, candidates, and interviews stay saved.
@else
The **{{ $planName }}** plan for {{ $companyName }} ends on **{{ $endsOn }}**. Plans don't renew automatically, so pay for the next period to keep your team working.

If you pay before it ends, the new period starts when the current one finishes. You won't lose any days.
@endif

<x-mail::button :url="$billingUrl">
{{ $trial ? 'Choose a plan' : 'Renew now' }}
</x-mail::button>

Pay by Visa, Mastercard, or American Express.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>

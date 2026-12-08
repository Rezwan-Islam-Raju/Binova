<x-mail::message>
# Payment received

Thanks for paying for HireJudge. Here are the details for {{ $payment->company?->name }}.

<x-mail::table>
| | |
|:--|:--|
| Plan | {{ $payment->plan?->name }} |
| Amount | {{ $amount }} |
| Period | {{ $startsOn }} to {{ $endsOn }} |
| Paid with | {{ $payment->payment_method ?: 'SSLCommerz' }} |
| Transaction ID | {{ $payment->provider_payment_id }} |
</x-mail::table>

@if ($startsLater)
Your current plan is still running, so this one starts on **{{ $startsOn }}**.
@endif

<x-mail::button :url="$receiptUrl">
View receipt
</x-mail::button>

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>

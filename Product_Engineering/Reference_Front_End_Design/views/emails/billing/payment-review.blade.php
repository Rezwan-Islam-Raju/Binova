<x-mail::message>
# A payment needs review

SSLCommerz marked this payment as risky, so the plan was not activated.

<x-mail::table>
| | |
|:--|:--|
| Company | {{ $payment->company?->name }} (ID {{ $payment->company_id }}) |
| Plan | {{ $payment->plan?->name }} |
| Amount | ${{ number_format((float) $payment->amount, 2) }} {{ $payment->currency }} |
| Transaction | {{ $payment->checkout_session_id }} |
| Bank reference | {{ $payment->provider_payment_id }} |
</x-mail::table>

Check it in the SSLCommerz merchant panel. If it is genuine, activate the plan for this company.

{{ config('app.name') }}
</x-mail::message>

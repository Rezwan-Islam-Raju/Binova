<x-mail::message>
# Verify your email

Hello {{ $userName }},

Use the following code to continue creating your HireJudge account. It expires in **10 minutes**.

<x-mail::panel>
**{{ $otp }}**
</x-mail::panel>

If you did not start a HireJudge signup, you can ignore this email.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>

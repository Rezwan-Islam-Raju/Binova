<x-mail::message>
# Reset your password

Hello {{ $userName }},

Use the following code to reset your HireJudge password. It expires in **10 minutes**.

<x-mail::panel>
**{{ $otp }}**
</x-mail::panel>

If you did not request a password reset, you can ignore this email.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>

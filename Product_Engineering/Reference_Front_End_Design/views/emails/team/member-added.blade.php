<x-mail::message>
# Welcome to {{ $companyName }}

Hello {{ $memberName }},

{{ $addedBy }} added you to the {{ $companyName }} hiring team on HireJudge as **{{ ucfirst($role) }}**.

Sign in with this email address. Your password is the one {{ $addedBy }} shared with you, or your existing HireJudge password if you already had an account.

<x-mail::button :url="$loginUrl">
Sign in
</x-mail::button>

Want your own password? Use [Forgot password]({{ $forgotUrl }}) and we'll email you a code to set a new one.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>

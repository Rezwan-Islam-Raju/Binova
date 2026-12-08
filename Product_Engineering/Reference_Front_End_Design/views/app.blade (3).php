<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        @php($meta = $page['props']['meta'] ?? null)
        @if ($meta)
        <title inertia>{{ $meta['title'] }} | HireJudge</title>
        <meta name="description" content="{{ $meta['description'] }}">
        <meta name="robots" content="index, follow, max-image-preview:large">
        <link rel="canonical" href="{{ $meta['url'] }}">

        <meta property="og:type" content="website">
        <meta property="og:site_name" content="HireJudge">
        <meta property="og:locale" content="en_US">
        <meta property="og:title" content="{{ $meta['title'] }}">
        <meta property="og:description" content="{{ $meta['description'] }}">
        <meta property="og:url" content="{{ $meta['url'] }}">
        <meta property="og:image" content="{{ $meta['image'] }}">
        <meta property="og:image:alt" content="{{ $meta['title'] }}">
        @if ($meta['image'] === url('/HireJudge.webp'))
        <meta property="og:image:width" content="1200">
        <meta property="og:image:height" content="630">
        <meta name="twitter:card" content="summary_large_image">
        @else
        <meta name="twitter:card" content="summary">
        @endif
        <meta name="twitter:title" content="{{ $meta['title'] }}">
        <meta name="twitter:description" content="{{ $meta['description'] }}">
        <meta name="twitter:image" content="{{ $meta['image'] }}">
        @isset($meta['schema'])
        <script type="application/ld+json">@json($meta['schema'])</script>
        @endisset
        @else
        <title inertia>HireJudge</title>
        <meta name="robots" content="noindex">
        @endif
        <meta name="theme-color" content="#121110">

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Manrope:wght@500..800&display=swap" rel="stylesheet">

        <script>
            (function () {
                var theme = 'dark';
                try {
                    var t = localStorage.getItem('hirejudge-theme');
                    if (t === 'light' || t === 'dark') theme = t;
                } catch (e) {}
                document.documentElement.setAttribute('data-theme', theme);
                document.documentElement.classList.toggle('dark', theme === 'dark');
                document.documentElement.style.colorScheme = theme;
            })();
        </script>

        @routes
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>

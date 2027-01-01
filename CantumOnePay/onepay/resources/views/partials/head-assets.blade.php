{{-- CSS bersama + aksen brand (nilai divalidasi di Brand::accent, aman untuk CSS) + meta PWA. --}}
<link rel="manifest" href="{{ route('pwa.manifest') }}">
<link rel="icon" type="image/svg+xml" href="{{ asset('assets/pwa-icon.svg') }}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="stylesheet" href="{{ asset('assets/app.css') }}?v={{ filemtime(public_path('assets/app.css')) }}">
<link rel="stylesheet" href="{{ asset('assets/ui.css') }}?v={{ filemtime(public_path('assets/ui.css')) }}">
@isset($brand)
<style>:root{--accent:{{ $brand->accent() }};--accent-2:{{ $brand->accentHover() }};--ok:{{ $brand->accent() }};--on-accent:{{ $brand->onAccent() }}}</style>
@endisset

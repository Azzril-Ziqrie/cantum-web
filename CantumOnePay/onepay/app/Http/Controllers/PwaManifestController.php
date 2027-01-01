<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use Illuminate\Http\Response;

/** Web App Manifest dinamis mengikuti nama & aksen brand resto agar bisa di-install sebagai PWA di tablet/HP kasir. */
class PwaManifestController extends Controller
{
    public function __invoke(): Response
    {
        $brand = Brand::current();
        $name = trim((string) $brand->name) !== '' ? $brand->name : 'Cantum OnePay';
        $shortName = mb_substr($name, 0, 12);

        $manifest = [
            'id' => '/staff',
            'name' => $name,
            'short_name' => $shortName,
            'description' => $brand->tagline ?: 'Sistem pemesanan dine-in & POS kasir F&B',
            'lang' => 'id',
            'start_url' => '/staff',
            'scope' => '/',
            'display' => 'standalone',
            'orientation' => 'any',
            'background_color' => '#f6f8fc',
            'theme_color' => $brand->accent(),
            'icons' => [
                [
                    'src' => asset('assets/pwa-icon.svg'),
                    'sizes' => 'any',
                    'type' => 'image/svg+xml',
                    'purpose' => 'any',
                ],
                [
                    'src' => asset('assets/pwa-icon-maskable.svg'),
                    'sizes' => 'any',
                    'type' => 'image/svg+xml',
                    'purpose' => 'maskable',
                ],
            ],
            'shortcuts' => [
                [
                    'name' => 'Denah meja',
                    'short_name' => 'Denah',
                    'url' => '/staff',
                ],
                [
                    'name' => 'Dapur dan bar',
                    'short_name' => 'Dapur',
                    'url' => '/staff/kitchen',
                ],
            ],
        ];

        return response(
            json_encode($manifest, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
            200,
            [
                'Content-Type' => 'application/manifest+json; charset=UTF-8',
                'Cache-Control' => 'public, max-age=3600',
            ]
        );
    }
}

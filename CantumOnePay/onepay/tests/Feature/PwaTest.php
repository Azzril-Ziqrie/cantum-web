<?php

namespace Tests\Feature;

use App\Models\Brand;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PwaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Brand::create([
            'id' => 1,
            'name' => 'Mangana Coffee',
            'tagline' => 'Pesan & bayar langsung dari meja',
            'accent_color' => '#1e293b',
            'tax_percent' => 10,
            'service_percent' => 5,
            'rounding_to' => 100,
            'enabled_methods' => 'qris',
        ]);
    }

    public function test_manifest_returns_brand_aware_pwa_metadata(): void
    {
        $response = $this->get(route('pwa.manifest'))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/manifest+json; charset=UTF-8');

        $data = json_decode((string) $response->getContent(), true, 512, JSON_THROW_ON_ERROR);

        $this->assertSame('Mangana Coffee', $data['name']);
        $this->assertSame('standalone', $data['display']);
        $this->assertSame('/staff', $data['start_url']);
        $this->assertSame('#1e293b', $data['theme_color']);
        $this->assertCount(2, $data['icons']);
        $this->assertCount(2, $data['shortcuts']);
    }

    public function test_pages_link_manifest_and_csp_allows_self_workers_and_manifest(): void
    {
        $response = $this->get(route('login'))
            ->assertOk()
            ->assertSee('rel="manifest"', false)
            ->assertSee('/manifest.webmanifest', false);

        $csp = (string) $response->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("worker-src 'self'", $csp);
        $this->assertStringContainsString("manifest-src 'self'", $csp);
    }

    public function test_service_worker_and_offline_page_assets_exist_and_stay_safe(): void
    {
        $swPath = public_path('sw.js');
        $offlinePath = public_path('offline.html');

        $this->assertFileExists($swPath);
        $this->assertFileExists($offlinePath);
        $this->assertFileExists(public_path('assets/pwa-icon.svg'));
        $this->assertFileExists(public_path('assets/pwa-icon-maskable.svg'));

        $sw = (string) file_get_contents($swPath);
        $this->assertStringContainsString("'/staff/api/'", $sw);
        $this->assertStringContainsString("'/kasera-webhook'", $sw);
        $this->assertStringContainsString("request.method !== 'GET'", $sw);

        $offline = (string) file_get_contents($offlinePath);
        $this->assertDoesNotMatchRegularExpression('/\son[a-z]+\s*=/i', $offline);
    }
}

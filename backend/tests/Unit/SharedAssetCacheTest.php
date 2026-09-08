<?php

namespace App\Tests\Unit;

use App\Controller\SharedAssetController;
use App\Service\SharedAssetCatalog;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;

class SharedAssetCacheTest extends TestCase
{
    public function testOnlyMatchingVersionedPublicAssetsAreCacheable(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'vrm-cache-');
        file_put_contents($file, 'sample motion');
        try {
            $catalog = $this->createMock(SharedAssetCatalog::class);
            $catalog->method('resolveDownload')->willReturn([
                'absolutePath' => $file,
                'downloadName' => 'sample.vrma',
                'mimeType' => 'application/octet-stream',
            ]);
            $controller = new SharedAssetController();
            $version = sprintf('%d-%d', filemtime($file), filesize($file));
            foreach ([$version, 'old-version', ''] as $requestedVersion) {
                $request = Request::create('/api/library/shared-file', 'GET', [
                    'catalog' => 'default_vrma', 'path' => 'sample.vrma', 'v' => $requestedVersion,
                ]);
                $response = $controller->download($request, $catalog);
                $this->assertSame($requestedVersion === $version, $response->isCacheable());
                $this->assertSame($requestedVersion === $version, $response->headers->hasCacheControlDirective('immutable'));
            }
        } finally {
            unlink($file);
        }
    }
}

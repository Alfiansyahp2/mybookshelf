<?php

namespace App\Services\Storage;

use App\Contracts\Storage\MediaStorageInterface;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use RuntimeException;
use Symfony\Component\HttpFoundation\Response;

class DiskMediaStorage implements MediaStorageInterface
{
    public function diskName(): string
    {
        return (string) config('filesystems.media_disk', 'public');
    }

    public function privateDiskName(): string
    {
        $configured = config('filesystems.private_media_disk');
        if (is_string($configured) && trim($configured) !== '') {
            return trim($configured);
        }

        $publicDisk = $this->diskName();

        // Keep private media (receipts/exports) off the web-linked public disk on local setups.
        return $publicDisk === 'public' ? 'local' : $publicDisk;
    }

    public function put(
        string $key,
        string $contents,
        ?string $mimeType = null,
        string $visibility = 'public'
    ): string {
        $normalizedKey = ltrim($key, '/');
        $options = ['visibility' => $visibility];

        if ($mimeType) {
            $options['ContentType'] = $mimeType;
        }

        $this->diskForKey($normalizedKey, $visibility)->put($normalizedKey, $contents, $options);

        return $normalizedKey;
    }

    public function exists(string $key): bool
    {
        $normalizedKey = $this->normalizeKey($key);
        if (! $normalizedKey) {
            return false;
        }

        return $this->diskForKey($normalizedKey)->exists($normalizedKey);
    }

    public function get(string $key): ?string
    {
        $normalizedKey = $this->normalizeKey($key);
        if (! $normalizedKey) {
            return null;
        }

        $disk = $this->diskForKey($normalizedKey);
        if (! $disk->exists($normalizedKey)) {
            return null;
        }

        return $disk->get($normalizedKey);
    }

    public function delete(?string $keyOrUrl): void
    {
        $key = $this->normalizeKey($keyOrUrl);
        if (! $key) {
            return;
        }

        $primaryDisk = $this->diskForKey($key);
        if ($primaryDisk->exists($key)) {
            $primaryDisk->delete($key);
        }

        if ($this->isPrivateKey($key) && $this->privateDiskName() !== $this->diskName()) {
            $legacyPublicDisk = $this->disk();
            if ($legacyPublicDisk->exists($key)) {
                $legacyPublicDisk->delete($key);
            }
        }
    }

    public function normalizeKey(?string $keyOrUrl): ?string
    {
        if (! is_string($keyOrUrl)) {
            return null;
        }

        $trimmed = trim($keyOrUrl);
        if ($trimmed === '') {
            return null;
        }

        if (str_starts_with($trimmed, 'http://') || str_starts_with($trimmed, 'https://')) {
            $path = (string) (parse_url($trimmed, PHP_URL_PATH) ?: '');
            if (str_contains($path, '/storage/')) {
                $afterStorage = explode('/storage/', $path, 2)[1] ?? '';

                return $afterStorage !== '' ? ltrim($afterStorage, '/') : null;
            }

            $cdnUrl = config('filesystems.media_cdn_url');
            if (is_string($cdnUrl) && $cdnUrl !== '' && str_starts_with($trimmed, rtrim($cdnUrl, '/').'/')) {
                return ltrim(substr($trimmed, strlen(rtrim($cdnUrl, '/').'/')), '/');
            }

            return null;
        }

        if (str_starts_with($trimmed, '/storage/')) {
            return ltrim(substr($trimmed, strlen('/storage/')), '/');
        }

        if (str_starts_with($trimmed, 'storage/')) {
            return ltrim(substr($trimmed, strlen('storage/')), '/');
        }

        return ltrim($trimmed, '/');
    }

    public function publicUrl(?string $keyOrUrl): ?string
    {
        if (! is_string($keyOrUrl) || trim($keyOrUrl) === '') {
            return null;
        }

        $trimmed = trim($keyOrUrl);
        $normalized = $this->normalizeKey($trimmed);

        // External non-storage URL (e.g., third-party cover link)
        if ($normalized === null) {
            return $trimmed;
        }

        $cdnUrl = config('filesystems.media_cdn_url');
        if (is_string($cdnUrl) && trim($cdnUrl) !== '') {
            return rtrim($cdnUrl, '/').'/'.$normalized;
        }

        return $this->diskForKey($normalized)->url($normalized);
    }

    public function temporarySignedUrl(string $key, int $minutes = 5): string
    {
        $normalizedKey = $this->normalizeKey($key) ?? ltrim($key, '/');
        $expiresAt = now()->addMinutes($minutes);
        $targetDisk = $this->isPrivateKey($normalizedKey)
            ? $this->privateDiskName()
            : $this->diskName();

        if (in_array($targetDisk, ['local', 'public'], true)) {
            return URL::temporarySignedRoute(
                'api.v1.media.signed',
                $expiresAt,
                ['key' => $normalizedKey]
            );
        }

        try {
            return $this->diskForKey($normalizedKey, 'private')->temporaryUrl($normalizedKey, $expiresAt);
        } catch (RuntimeException) {
            return URL::temporarySignedRoute(
                'api.v1.media.signed',
                $expiresAt,
                ['key' => $normalizedKey]
            );
        }
    }

    public function streamResponse(string $key, bool $download = false): Response
    {
        $normalizedKey = $this->normalizeKey($key);
        if (! $normalizedKey || str_contains($normalizedKey, '..')) {
            abort(404, 'Media asset not found');
        }

        $disk = $this->diskForKey($normalizedKey, 'private');
        if (! $disk->exists($normalizedKey)) {
            abort(404, 'Media asset not found');
        }

        $mimeType = $disk->mimeType($normalizedKey) ?: 'application/octet-stream';
        $isSafeInlineImage = in_array($mimeType, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], true);
        $mustAttach = $download || ! $isSafeInlineImage;
        $safeName = str_replace(["\r", "\n", '"'], '', basename($normalizedKey));

        $headers = [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store, max-age=0',
        ];

        $response = $mustAttach
            ? $disk->download($normalizedKey, $safeName, $headers)
            : $disk->response($normalizedKey, $safeName, $headers);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        if ($mustAttach && ! $response->headers->has('Content-Disposition')) {
            $response->headers->set('Content-Disposition', 'attachment; filename="'.$safeName.'"');
        }

        return $response;
    }

    private function isPrivateKey(string $normalizedKey): bool
    {
        return str_starts_with($normalizedKey, 'receipts/')
            || str_starts_with($normalizedKey, 'exports/');
    }

    private function diskForKey(string $normalizedKey, ?string $visibility = null): FilesystemAdapter
    {
        $targetDisk = ($visibility === 'private' || $this->isPrivateKey($normalizedKey))
            ? $this->privateDiskName()
            : $this->diskName();

        /** @var FilesystemAdapter $adapter */
        $adapter = Storage::disk($targetDisk);

        return $adapter;
    }

    private function disk(): FilesystemAdapter
    {
        /** @var FilesystemAdapter $adapter */
        $adapter = Storage::disk($this->diskName());

        return $adapter;
    }
}

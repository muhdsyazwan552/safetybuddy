<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;
use Throwable;

/** The FAQ video tutorials (config/tutorials.php) and where they live on S3. */
final class TutorialVideos
{
    public static function videoPath(array $video): string
    {
        return self::base($video).'.mp4';
    }

    public static function posterPath(array $video): string
    {
        return self::base($video).'.jpg';
    }

    /**
     * Videos for the FAQ page, grouped by FAQ tab, each with signed links (the bucket is private).
     * If S3 is not set up or cannot be reached, the page still opens without videos.
     *
     * @return array<string, list<array{slug: string, folder: string, title: string, summary: string, seconds: int, web: bool, url: string, poster: string}>>
     */
    public static function forFaq(): array
    {
        try {
            $disk = Storage::disk('s3');
            $until = now()->addHours((int) config('tutorials.link_hours', 6));
            $byTab = [];
            foreach (config('tutorials.videos', []) as $video) {
                if (! empty($video['draft'])) {
                    continue; // added by video-tutorials/new-video.mjs, not uploaded yet
                }
                $byTab[$video['tab']][] = [
                    'slug' => $video['slug'],
                    'folder' => $video['folder'],
                    'title' => $video['title'],
                    'summary' => $video['summary'],
                    'seconds' => (int) $video['seconds'],
                    'web' => (bool) ($video['web'] ?? false),
                    'url' => $disk->temporaryUrl(self::videoPath($video), $until),
                    'poster' => $disk->temporaryUrl(self::posterPath($video), $until),
                ];
            }

            return $byTab;
        } catch (Throwable $exception) {
            report($exception);

            return [];
        }
    }

    private static function base(array $video): string
    {
        return trim((string) config('tutorials.prefix', 'tutorials'), '/').'/'.$video['folder'].'/'.$video['slug'];
    }
}

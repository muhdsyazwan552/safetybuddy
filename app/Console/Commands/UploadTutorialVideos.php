<?php

namespace App\Console\Commands;

use App\Support\TutorialVideos;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

/**
 * Uploads the FAQ video tutorials (config/tutorials.php) to S3, one folder per role:
 * tutorials/<folder>/<slug>.mp4 and <slug>.jpg (poster).
 * Files are read from docs/videos/<slug>.mp4 and docs/videos/posters/<slug>.jpg.
 */
class UploadTutorialVideos extends Command
{
    protected $signature = 'tutorials:upload
        {slugs?* : Only these videos (default: all in config/tutorials.php)}
        {--from=docs/videos : Folder with the rendered videos, relative to the project}
        {--posters-only : Upload only the poster images}';

    protected $description = 'Upload the FAQ video tutorials and their posters to S3, in a folder per role';

    public function handle(): int
    {
        $from = base_path(trim($this->option('from'), '/\\'));
        $only = $this->argument('slugs');
        $videos = array_values(array_filter(
            config('tutorials.videos', []),
            fn ($v) => !$only || in_array($v['slug'], $only, true)
        ));
        if (!$videos) {
            $this->error('No matching videos in config/tutorials.php.');

            return self::FAILURE;
        }

        $disk = Storage::disk('s3');
        $failed = 0;
        foreach ($videos as $video) {
            $files = [
                [$from.'/'.$video['slug'].'.mp4', TutorialVideos::videoPath($video), 'video/mp4'],
                [$from.'/posters/'.$video['slug'].'.jpg', TutorialVideos::posterPath($video), 'image/jpeg'],
            ];
            if ($this->option('posters-only')) {
                $files = [$files[1]];
            }
            foreach ($files as [$local, $key, $type]) {
                if (!is_file($local)) {
                    $this->warn("missing  {$local}");
                    $failed++;
                    continue;
                }
                $stream = fopen($local, 'r');
                $ok = $disk->put($key, $stream, ['ContentType' => $type, 'CacheControl' => 'private, max-age=86400']);
                if (is_resource($stream)) {
                    fclose($stream);
                }
                if ($ok) {
                    $this->line(sprintf('uploaded %s (%s KB)', $key, number_format(filesize($local) / 1024)));
                } else {
                    $this->error("failed   {$key}");
                    $failed++;
                }
            }
        }

        $failed ? $this->warn("{$failed} file(s) not uploaded.") : $this->info('All uploaded.');

        return $failed ? self::FAILURE : self::SUCCESS;
    }
}

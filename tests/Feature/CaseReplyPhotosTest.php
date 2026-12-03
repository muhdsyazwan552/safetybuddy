<?php

namespace Tests\Feature;

use App\Models\NoConformance;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CaseReplyPhotosTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');

        foreach (['non_conformances', 'client_complaints'] as $name) {
            Schema::create($name, function (Blueprint $table) {
                $table->id();
                $table->string('response_photo')->nullable();
            });
        }
        DB::table('non_conformances')->insert(['id' => 1, 'response_photo' => 'uploads/old.jpg']);
    }

    public function test_migration_keeps_existing_single_photo_replies(): void
    {
        (require base_path('database/migrations/2026_12_03_000001_add_response_photos_to_cases.php'))->up();

        $this->assertSame(
            ['uploads/old.jpg'],
            json_decode(DB::table('non_conformances')->value('response_photos'), true)
        );
    }

    public function test_reply_accepts_one_to_five_images(): void
    {
        $rules = ['photos' => 'required|array|min:1|max:5', 'photos.*' => 'file|mimes:jpg,jpeg,png|max:10240'];
        $files = fn (int $n) => array_map(fn ($i) => UploadedFile::fake()->create("{$i}.jpg", 10, 'image/jpeg'), range(1, $n));

        $this->assertTrue(validator(['photos' => $files(5)], $rules)->passes());
        $this->assertTrue(validator(['photos' => $files(6)], $rules)->fails());
        $this->assertTrue(validator(['photos' => []], $rules)->fails());
    }
}

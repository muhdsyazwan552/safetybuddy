<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class QaFixesTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');
    }

    private function route(string $method, string $uri): ?\Illuminate\Routing\Route
    {
        return collect(Route::getRoutes())->first(fn ($r) => $r->uri() === $uri && in_array($method, $r->methods(), true));
    }

    public function test_leftover_pages_are_gone(): void
    {
        $this->assertNull($this->route('GET', 'debug/project/{id}'));
        $this->assertNull($this->route('GET', 'product'));
    }

    public function test_public_contractor_forms_are_rate_limited(): void
    {
        foreach (['subcon/{token}/staff', 'subcon/{token}/staff/{staffId}/certifications'] as $uri) {
            $this->assertContains('throttle:30,1', $this->route('POST', $uri)->gatherMiddleware(), $uri);
        }
    }

    public function test_another_companys_people_cannot_be_assigned_to_a_project(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->unsignedBigInteger('role_id');
        });
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
        });
        foreach (['company_staff', 'subcon_company', 'subcon_staff'] as $name) {
            Schema::create($name, function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('company_id');
            });
        }
        Schema::create('project_assign', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('project_id');
            $table->string('entity_type');
            $table->unsignedBigInteger('entity_id');
            $table->string('role_assignment')->nullable();
            $table->string('notes')->nullable();
            $table->timestamps();
        });
        DB::table('users')->insert(['id' => 1, 'company_id' => 1, 'role_id' => 2]);
        DB::table('projects')->insert(['id' => 1, 'company_id' => 1]);
        DB::table('company_staff')->insert([['id' => 1, 'company_id' => 1], ['id' => 2, 'company_id' => 2]]);
        DB::table('subcon_company')->insert([['id' => 1, 'company_id' => 1], ['id' => 2, 'company_id' => 2]]);
        // a contractor's worker stores the contractor's id in company_id
        DB::table('subcon_staff')->insert([['id' => 1, 'company_id' => 1], ['id' => 2, 'company_id' => 2]]);
        $this->actingAs(User::findOrFail(1));

        $add = fn (string $type, int $id) => app(\App\Http\Controllers\ProjectController::class)->addExecutor(
            \App\Models\Project::findOrFail(1),
            \Illuminate\Http\Request::create('/x', 'POST', ['entity_type' => $type, 'executor_id' => $id])
        );

        foreach (['staff', 'compsub', 'subcon'] as $type) {
            $add($type, 2);
        }
        $this->assertSame(0, DB::table('project_assign')->count());

        foreach (['staff', 'compsub', 'subcon'] as $type) {
            $add($type, 1);
        }
        $this->assertSame(3, DB::table('project_assign')->count());
    }
}

<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Http\Middleware\EnsureAccountActive;
use App\Http\Middleware\EnsureCompanyPurchased;
use App\Models\Inspection;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class VisitReviewTest extends TestCase
{
    public function test_supervisor_and_manager_can_review_a_visit_with_open_cases(): void
    {
        $this->withoutMiddleware([EnsureAccountActive::class, EnsureCompanyPurchased::class]);
        config([
            'database.default' => 'sqlite',
            'database.connections.sqlite.database' => ':memory:',
        ]);
        DB::purge('sqlite');

        $reviewColumns = 'status TEXT, verified_by INTEGER, verified_at TEXT, approved_by INTEGER, approved_at TEXT, review_comment TEXT, updated_at TEXT';
        DB::statement('CREATE TABLE projects (id INTEGER PRIMARY KEY, company_id INTEGER)');
        DB::statement('CREATE TABLE company_staff (id INTEGER PRIMARY KEY, user_id INTEGER, company_id INTEGER)');
        DB::statement("CREATE TABLE toolbox_talks (id INTEGER PRIMARY KEY, project_id INTEGER, $reviewColumns)");
        DB::statement("CREATE TABLE inspections (id INTEGER PRIMARY KEY, company_id INTEGER, toolbox_talk_id INTEGER, evaluation TEXT, $reviewColumns)");

        $supervisor = (new User)->forceFill(['id' => 1, 'company_id' => 1, 'role_id' => UserRole::Supervisor->value]);
        $manager = (new User)->forceFill(['id' => 2, 'company_id' => 1, 'role_id' => UserRole::Manager->value]);
        DB::table('company_staff')->insert([
            ['id' => 10, 'user_id' => $supervisor->id, 'company_id' => 1],
            ['id' => 20, 'user_id' => $manager->id, 'company_id' => 1],
        ]);
        DB::table('projects')->insert(['id' => 1, 'company_id' => 1]);
        DB::table('toolbox_talks')->insert(['id' => 1, 'project_id' => 1, 'status' => Inspection::STATUS_PENDING]);

        $cases = [1 => ['non_conformances', 'nonconformance'], 2 => ['client_complaints', 'clientcomplaint']];
        foreach ($cases as $id => [$table, $evaluation]) {
            DB::statement("CREATE TABLE $table (inspection_id INTEGER, status TEXT)");
            DB::table('inspections')->insert([
                'id' => $id,
                'company_id' => 1,
                'toolbox_talk_id' => 1,
                'evaluation' => $evaluation,
                'status' => Inspection::STATUS_PENDING,
            ]);
            DB::table($table)->insert(['inspection_id' => $id, 'status' => 'open']);
        }

        $this->actingAs($supervisor)->post('/review/visits/1/verify')->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseHas('toolbox_talks', ['id' => 1, 'status' => Inspection::STATUS_VERIFIED, 'verified_by' => 10]);
        foreach (array_keys($cases) as $id) {
            $this->assertDatabaseHas('inspections', ['id' => $id, 'status' => Inspection::STATUS_VERIFIED, 'verified_by' => 10]);
        }

        $this->actingAs($manager)->post('/review/visits/1/approve')->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseHas('toolbox_talks', ['id' => 1, 'status' => Inspection::STATUS_APPROVED, 'approved_by' => 20]);
        foreach ($cases as $id => [$table]) {
            $this->assertDatabaseHas('inspections', ['id' => $id, 'status' => Inspection::STATUS_APPROVED, 'approved_by' => 20]);
            $this->assertDatabaseHas($table, ['inspection_id' => $id, 'status' => 'open']);
        }
    }
}

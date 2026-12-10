<?php

namespace Tests\Feature;

use App\Models\SubconCompany;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ContractorInspectionDetailTest extends TestCase
{
    public function test_only_the_affected_subcontractor_leader_can_view_the_linked_inspection(): void
    {
        config([
            'database.default' => 'sqlite',
            'database.connections.sqlite.database' => ':memory:',
        ]);
        DB::purge('sqlite');

        DB::statement('CREATE TABLE subcon_company (id INTEGER PRIMARY KEY, name TEXT, public_token TEXT)');
        DB::statement('CREATE TABLE inspections (id INTEGER PRIMARY KEY, subcon_company_id INTEGER, status TEXT, evaluation TEXT, review_comment TEXT)');
        DB::statement('CREATE TABLE non_conformances (id INTEGER PRIMARY KEY, inspection_id INTEGER, status TEXT)');
        DB::table('subcon_company')->insert([
            ['id' => 1, 'name' => 'Assigned contractor', 'public_token' => 'assigned'],
            ['id' => 2, 'name' => 'Other contractor', 'public_token' => 'other'],
        ]);
        DB::table('inspections')->insert([
            'id' => 8,
            'subcon_company_id' => 1,
            'status' => 'approved',
            'evaluation' => 'nonconformance',
            'review_comment' => 'Internal review comment',
        ]);
        DB::table('non_conformances')->insert(['id' => 3, 'inspection_id' => 8, 'status' => 'open']);

        $key = SubconCompany::leaderKeyFor('assigned');
        $this->get('/subcon/assigned/cases/nc/3/inspection')->assertForbidden();
        $this->get('/subcon/other/cases/nc/3/inspection?leader_key=' . SubconCompany::leaderKeyFor('other'))->assertNotFound();
        $this->get('/subcon/assigned/cases/nc/3/inspection?leader_key=' . $key)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Contractor/InspectionDetail')
                ->where('inspection.id', 8)
                ->where('inspection.status', 'approved')
                ->missing('inspection.review_comment')
                ->where('case_href', '/subcon/assigned/cases/nc/3?leader_key=' . $key)
            );
        $this->get('/subcon/assigned/cases/nc/3?leader_key=' . $key)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Contractor/CaseDetail')
                ->where('item.state', 'open')
            );
    }
}

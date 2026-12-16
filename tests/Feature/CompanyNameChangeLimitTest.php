<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** The company admin may rename the company twice; after that the name is permanent. */
class CompanyNameChangeLimitTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');
        $this->withoutMiddleware(\App\Http\Middleware\EnsureCompanyPurchased::class);

        Schema::create('company', function (Blueprint $table) {
            $table->id();
            foreach (['uuid', 'name', 'code', 'email', 'contact', 'whatsapp', 'registration_no', 'address', 'city', 'postcode', 'state'] as $column) {
                $table->string($column)->nullable();
            }
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->timestamps();
        });
        (require database_path('migrations/2026_12_14_000002_add_name_changes_to_company.php'))->up();
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('password');
            $table->unsignedBigInteger('company_id')->nullable();
            $table->unsignedInteger('role_id');
            $table->timestamp('deactivated_at')->nullable();
            $table->timestamps();
        });

        DB::table('company')->insert(['id' => 1, 'name' => 'Mega  Build', 'code' => 'MB']);
        DB::table('users')->insert(['id' => 1, 'name' => 'Siti', 'email' => 'siti@example.com', 'password' => 'x', 'company_id' => 1, 'role_id' => 2]);
        $this->actingAs(User::findOrFail(1));
    }

    private function save(string $name, array $extra = [])
    {
        return $this->put(route('company.details.update'), ['name' => $name] + $extra);
    }

    public function test_the_name_can_be_changed_twice_then_it_is_permanent(): void
    {
        $this->save('Mega Build Sdn Bhd')->assertSessionHasNoErrors();
        $this->assertSame(1, Company::find(1)->name_changes);

        $this->save('Mega Build Engineering Sdn Bhd')->assertSessionHasNoErrors();
        $this->assertSame(0, Company::find(1)->nameChangesLeft());

        $this->save('Another Name')->assertSessionHasErrors('name');
        $company = Company::find(1);
        $this->assertSame('Mega Build Engineering Sdn Bhd', $company->name);
        $this->assertSame(2, $company->name_changes);
    }

    public function test_other_details_can_still_be_saved_after_the_name_is_permanent(): void
    {
        DB::table('company')->where('id', 1)->update(['name' => 'Mega Build', 'name_changes' => 2]);

        $this->save('Mega Build', ['city' => 'Kuching'])->assertSessionHasNoErrors();

        $this->assertSame('Kuching', Company::find(1)->city);
    }

    public function test_saving_without_changing_the_name_uses_no_change(): void
    {
        // extra spaces in the stored name, or typed around it, are not a new name
        $this->save('  Mega Build ', ['city' => 'Miri'])->assertSessionHasNoErrors();

        $company = Company::find(1);
        $this->assertSame(0, $company->name_changes);
        $this->assertSame('Mega  Build', $company->name);
        $this->assertSame('Miri', $company->city);
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('refusedNames')]
    public function test_a_new_name_that_breaks_a_rule_is_refused_with_the_reason(string $name, string $reason): void
    {
        DB::table('company')->insert(['id' => 2, 'name' => 'Kenyalang Builders Sdn Bhd', 'code' => 'KB']);

        $this->save($name)->assertSessionHasErrors(['name' => $reason]);

        $company = Company::find(1);
        $this->assertSame('Mega  Build', $company->name);
        $this->assertSame(0, $company->name_changes); // a refused name uses no change
    }

    public static function refusedNames(): array
    {
        return [
            'empty' => ['   ', 'Enter the company name.'],
            'too short' => ['AB', 'The company name is too short: it needs at least 3 letters or numbers, with at least one letter.'],
            'numbers only' => ['12345', 'The company name is too short: it needs at least 3 letters or numbers, with at least one letter.'],
            'odd characters' => ['Mega Build #1 *', 'The company name may use letters, numbers, spaces and & . , \' ( ) - / @ + only.'],
            'too long' => [str_repeat('A', 151), 'The company name is too long: use up to 150 characters.'],
            'another company has it' => ['  kenyalang builders SDN BHD ', 'Another company on Safety Buddy already uses this name. Use your full registered name (as in SSM), for example with "Sdn Bhd".'],
        ];
    }

    public function test_names_with_common_company_characters_are_accepted(): void
    {
        $this->save("Mega Build (M) Sdn. Bhd. & Co - Engineering/Works")->assertSessionHasNoErrors();

        $this->assertSame("Mega Build (M) Sdn. Bhd. & Co - Engineering/Works", Company::find(1)->name);
    }

    public function test_an_old_invalid_phone_left_untouched_does_not_block_a_new_name(): void
    {
        // saved before phone numbers were checked
        DB::table('company')->where('id', 1)->update(['contact' => '0000000000', 'whatsapp' => '0812345678']);

        $this->save('Mega Build Sdn Bhd', ['contact' => '0000000000', 'whatsapp' => '081-234 5678'])->assertSessionHasNoErrors();

        $company = Company::find(1);
        $this->assertSame('Mega Build Sdn Bhd', $company->name);
        $this->assertSame(1, $company->name_changes);
        $this->assertSame('0000000000', $company->contact); // kept as it was
        $this->assertSame('0812345678', $company->whatsapp);
    }

    public function test_a_newly_typed_invalid_phone_is_still_refused(): void
    {
        DB::table('company')->where('id', 1)->update(['contact' => '0000000000']);

        $this->save('Mega Build Sdn Bhd', ['contact' => '0111'])->assertSessionHasErrors('contact');

        $company = Company::find(1);
        $this->assertSame('Mega  Build', $company->name); // nothing saved
        $this->assertSame('0000000000', $company->contact);
    }

    public function test_settings_shows_how_many_changes_are_left(): void
    {
        DB::table('company')->where('id', 1)->update(['name_changes' => 1]);

        $this->assertSame(1, Company::find(1)->nameChangesLeft());
        $this->assertSame(2, Company::NAME_CHANGE_LIMIT);
    }
}

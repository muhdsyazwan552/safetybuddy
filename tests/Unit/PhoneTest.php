<?php

namespace Tests\Unit;

use App\Casts\MalaysianPhone as MalaysianPhoneCast;
use App\Rules\MalaysianPhone;
use App\Support\Phone;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class PhoneTest extends TestCase
{
    public static function validNumbers(): array
    {
        return [
            '0189736328' => ['0189736328', '+60189736328', '018-973 6328'],
            '+60 18-973 6328' => ['+60 18-973 6328', '+60189736328', '018-973 6328'],
            '60189736328' => ['60189736328', '+60189736328', '018-973 6328'],
            '+60 018-973 6328' => ['+60 018-973 6328', '+60189736328', '018-973 6328'],
            '(018) 973.6328' => ['(018) 973.6328', '+60189736328', '018-973 6328'],
            '18-973 6328' => ['18-973 6328', '+60189736328', '018-973 6328'],
            '011-2345 6789' => ['011-2345 6789', '+601123456789', '011-2345 6789'],
            '03-1234 5678' => ['03-1234 5678', '+60312345678', '03-1234 5678'],
            '082-123456' => ['082-123456', '+6082123456', '082-12 3456'],
            '07-123 4567' => ['07-123 4567', '+6071234567', '07-123 4567'],
            '015-4600 1234' => ['015-4600 1234', '+601546001234', '015-4600 1234'],
            'stored landline' => ['+60312345678', '+60312345678', '03-1234 5678'],
        ];
    }

    #[DataProvider('validNumbers')]
    public function test_valid_numbers_normalize_and_format(string $raw, string $e164, string $display): void
    {
        $this->assertSame($e164, Phone::normalize($raw));
        $this->assertSame($display, Phone::format($raw));
        $this->assertSame($display, Phone::format($e164));
    }

    public function test_local_digits(): void
    {
        $this->assertSame('0189736328', Phone::localDigits('+60 18-973 6328'));
        $this->assertNull(Phone::localDigits('999999'));
    }

    public static function invalidNumbers(): array
    {
        return array_map(fn ($v) => [$v], ['-', '999999', '012345678901', '0123', '+65 9123 4567', '0012345678', 'abc', '012-345 678a', '1300-88-1234', '1800 88 1234', '+60 1300 88 1234', '1-300-88-1234', '+6012345678901', '012-3456 7890']);
    }

    #[DataProvider('invalidNumbers')]
    public function test_invalid_numbers_are_null_and_display_raw(string $raw): void
    {
        $this->assertNull(Phone::normalize($raw));
        $this->assertNull(Phone::localDigits($raw));
        $this->assertSame($raw, Phone::format($raw));
    }

    public function test_blank_normalizes_to_null(): void
    {
        $this->assertNull(Phone::normalize(''));
        $this->assertNull(Phone::normalize(null));
        $this->assertNull(Phone::normalize('  '));
        $this->assertNull(Phone::format(null));
    }

    public function test_password_candidates(): void
    {
        $this->assertEqualsCanonicalizing(
            ['0123456789', '+60123456789', '60123456789', '012-3456789', '012 345 6789'],
            Phone::passwordCandidates('012-345 6789')
        );
        $this->assertEqualsCanonicalizing(
            ['0189736328', '+60189736328', '60189736328', '018-973 6328', '018 973 6328'],
            Phone::passwordCandidates('018-9736328')
        );
        $this->assertSame([], Phone::passwordCandidates('abc'));
    }

    public function test_rule_accepts_only_canonical(): void
    {
        $passes = function (string $value): bool {
            $failed = false;
            (new MalaysianPhone)->validate('phone', $value, function () use (&$failed) {
                $failed = true;
            });

            return ! $failed;
        };

        $this->assertTrue($passes('+60123456789'));
        $this->assertFalse($passes('0123456789'));
        $this->assertFalse($passes('+6012345678901'));
    }

    public function test_normalize_request(): void
    {
        $request = Request::create('/', 'POST', [
            'a' => '012-345 6789', 'b' => '', 'c' => '-', 'd' => 'n/a', 'e' => '  ',
            'f' => '12345', 'g' => ['x'], 'h' => null,
        ]);
        Phone::normalizeRequest($request, 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'missing');

        $this->assertSame('+60123456789', $request->input('a'));
        $this->assertNull($request->input('b'));
        $this->assertNull($request->input('c'));
        $this->assertNull($request->input('d'));
        $this->assertNull($request->input('e'));
        $this->assertSame('12345', $request->input('f'));
        $this->assertSame(['x'], $request->input('g'));
        $this->assertNull($request->input('h'));
        $this->assertFalse($request->has('missing'));
    }

    public function test_cast(): void
    {
        $cast = new MalaysianPhoneCast;
        $model = new class extends Model {};

        $this->assertSame('+60123456789', $cast->set($model, 'p', '012-345 6789', []));
        $this->assertSame('999999', $cast->set($model, 'p', ' 999999 ', []));
        $this->assertNull($cast->set($model, 'p', '', []));
        $this->assertNull($cast->set($model, 'p', null, []));
        $this->assertSame('999999', $cast->get($model, 'p', '999999', []));
        $this->assertSame('012-345 6789', $cast->get($model, 'p', '+60123456789', []));
        $this->assertNull($cast->get($model, 'p', null, []));
    }
}

<?php

namespace App\Support;

use Illuminate\Http\Request;

/** Malaysian phone numbers: stored as +60…, shown as 018-973 6328. */
class Phone
{
    public const MESSAGE = 'Enter a valid Malaysian phone number, e.g. 012-345 6789.';

    /** "+60189736328", or null when blank or not a Malaysian number. */
    public static function normalize(?string $raw): ?string
    {
        $local = self::localDigits($raw);

        return $local === null ? null : '+60'.substr($local, 1);
    }

    /** "0189736328", or null when blank or not a Malaysian number. */
    public static function localDigits(?string $raw): ?string
    {
        $raw = trim((string) $raw);
        if ($raw === '' || preg_match('/[A-Za-z]/', $raw)) {
            return null;
        }

        $digits = preg_replace('/\D/', '', $raw);
        $international = str_starts_with($raw, '+');
        if (! $international && str_starts_with($digits, '00')) {
            $digits = substr($digits, 2);
            $international = true;
        }

        $hasCountryCode = false;
        if (str_starts_with($digits, '60') && strlen($digits) - 2 >= 8 && strlen($digits) - 2 <= 11) {
            $digits = substr($digits, 2);
            $hasCountryCode = true;
        } elseif ($international) {
            return null;
        }

        if ($digits === '') {
            return null;
        }
        if (! str_starts_with($digits, '0') && ($hasCountryCode || str_starts_with($digits, '1'))) {
            $digits = '0'.$digits;
        }

        return self::isValidLocal($digits) ? $digits : null;
    }

    /** Display form; the raw value is returned unchanged when it is not a valid number. */
    public static function format(?string $raw): ?string
    {
        $local = self::localDigits($raw);
        if ($local === null) {
            return $raw;
        }

        $len = strlen($local);
        if (str_starts_with($local, '01')) {
            return substr($local, 0, 3).'-'.substr($local, 3, $len - 7).' '.substr($local, -4);
        }
        if (str_starts_with($local, '03')) {
            return '03-'.substr($local, 2, 4).' '.substr($local, 6);
        }
        if (str_starts_with($local, '08')) {
            return substr($local, 0, 3).'-'.substr($local, 3, 2).' '.substr($local, 5);
        }

        return substr($local, 0, 2).'-'.substr($local, 2, $len - 6).' '.substr($local, -4);
    }

    /** Every other spelling of the same number, for matching passwords made from an old phone value. */
    public static function passwordCandidates(string $typed): array
    {
        $local = self::localDigits($typed);
        if ($local === null) {
            return [];
        }

        $national = substr($local, 1);
        $display = self::format($local);
        $prefix = str_starts_with($local, '01') || str_starts_with($local, '08') ? 3 : 2;
        $spellings = [
            $local,
            '+60'.$national,
            '60'.$national,
            $display,
            substr($local, 0, $prefix).'-'.substr($local, $prefix),
            str_replace('-', ' ', $display),
        ];

        return array_values(array_unique(array_filter($spellings, fn ($s) => $s !== $typed && $s !== trim($typed))));
    }

    /** Rewrite each submitted phone field to +60…; blank becomes null; unparsable stays as typed. */
    public static function normalizeRequest(Request $request, string ...$fields): void
    {
        foreach ($fields as $field) {
            if (! $request->has($field)) {
                continue;
            }
            $value = $request->input($field);
            if (! is_string($value) && $value !== null) {
                continue;
            }
            if (! preg_match('/\d/', (string) $value)) {
                $request->merge([$field => null]);
            } elseif (($e164 = self::normalize($value)) !== null) {
                $request->merge([$field => $e164]);
            }
        }
    }

    private static function isValidLocal(string $d): bool
    {
        $len = strlen($d);

        return match (true) {
            str_starts_with($d, '011'), str_starts_with($d, '015') => $len === 10 || $len === 11,
            str_starts_with($d, '01') => $len === 10,
            str_starts_with($d, '03') => $len === 10,
            str_starts_with($d, '08') => $len === 9,
            (bool) preg_match('/^0[2-9]/', $d) => $len === 9 || $len === 10,
            default => false,
        };
    }
}

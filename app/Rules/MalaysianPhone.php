<?php

namespace App\Rules;

use App\Support\Phone;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Passes only the canonical +60… form; run Phone::normalizeRequest() first. */
class MalaysianPhone implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || Phone::normalize($value) !== $value) {
            $fail(Phone::MESSAGE);
        }
    }
}

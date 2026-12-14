<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ProfileUpdateRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        \App\Support\Phone::normalizeRequest($this, 'phone');
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // the account email is the login and cannot be changed here, so it is not accepted
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', new \App\Rules\MalaysianPhone],
        ];
    }
}

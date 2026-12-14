# Malaysian Phone Format Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every phone number in the system is a valid Malaysian number, stored as `+60…` and shown as `018-973 6328`.

**Architecture:** One PHP helper (`App\Support\Phone`) holds all parsing/formatting rules. An Eloquent cast applies it on every
read/write of the six phone columns; a validation rule plus a request normaliser apply it on every form. A matching JS helper
and `PhoneInput` component format while typing.

**Tech Stack:** Laravel 11 (PHP 8.4 at `/c/laragon/bin/php/php-8.4.17-Win32-vs17-x64/php.exe`), Inertia + React, PHPUnit.

**Spec:** `docs/superpowers/specs/2026-12-14-malaysian-phone-format-design.md`

## Global Constraints

- Malaysian numbers only. Stored form: `+60` + national digits, e.g. `+60189736328`.
- Display: `01X-XXX XXXX` (10 digits), `01X-XXXX XXXX` (11 digits), `03-XXXX XXXX`, `08X-XX XXXX`, other `0X-XXX XXXX` / `0X-XXXX XXXX`.
- Valid local forms: `01X` 10 or 11 digits; `03` 10 digits; `08X` 9 digits; other `0[2-9]` 9 or 10 digits.
- Error copy: `Enter a valid Malaysian phone number, e.g. 012-345 6789.`
- Placeholder copy everywhere: `012-345 6789`.
- Columns with the cast: `users.phone`, `company.contact`, `company.whatsapp`, `company_staff.contact`, `subcon_company.contact`, `subcon_staff.contact`.
- `.env` points at a remote MySQL. Never run `php artisan migrate` without the user's explicit go-ahead. Tests use sqlite `:memory:` (see `tests/Feature/TemporaryPasswordTest.php` setUp).
- Do not commit unless the user asks.

## Review Focus

1. Legacy junk already in the DB (`-`, `999999`) must still display (raw) and must not block unrelated edits — e.g. a contractor leader toggling a worker's status (`status_only`) with an old invalid phone. Test in Task 3.
2. Same number typed two ways (`0123456789` then `+60 12-345 6789`) must hit the `unique` rule. Test in Task 3.
3. Existing staff whose password hash was made from `0123456789` still sign in typing `012-345 6789` or `+60123456789`. Test in Task 2.
4. Optional fields (`company.contact`, `whatsapp`, `users.phone` in profile/admin) left blank stay `null`, not an error. Test in Task 1 (`normalize('')`) and Task 3.
5. Clearing a PhoneInput, pasting `+60 12-345 6789`, or typing past the max length must not produce garbage. Manual check in Task 4.

---

### Task 1: `Phone` helper, validation rule, cast

**Files:**
- Create: `app/Support/Phone.php`, `app/Rules/MalaysianPhone.php`, `app/Casts/MalaysianPhone.php`
- Modify: `app/Support/FreeTrial.php` (`normalisePhone` delegates to `Phone::localDigits`, falling back to the current digits-only result)
- Modify casts in `app/Models/User.php`, `Company.php`, `CompanyStaff.php`, `SubconCompany.php`, `SubconStaff.php`
- Test: `tests/Unit/PhoneTest.php`

**Interfaces (produces):**
- `Phone::normalize(?string $raw): ?string` — `+60…` or null (null for blank and for invalid).
- `Phone::localDigits(?string $raw): ?string` — `0189736328` or null.
- `Phone::format(?string $raw): ?string` — display form; raw value unchanged when invalid; null stays null.
- `Phone::passwordCandidates(string $typed): array` — every other spelling (local digits, E.164, display) of a valid number, excluding `$typed`; `[]` if invalid.
- `Phone::normalizeRequest(Request $request, string ...$fields): void` — replaces each present, parsable field with its E.164 form; blank → null; unparsable left as typed.
- `Phone::MESSAGE` = the error copy.
- `new \App\Rules\MalaysianPhone` — passes iff `Phone::normalize($value) === $value`.
- Cast `App\Casts\MalaysianPhone`: `set` → `Phone::normalize($v) ?? (trim($v) ?: null)`; `get` → `Phone::format($v)`.

- [ ] **Step 1: Write the failing tests** (`tests/Unit/PhoneTest.php`, extends `PHPUnit\Framework\TestCase`)

```php
// data provider: raw => [e164, display]
'0189736328' => ['+60189736328', '018-973 6328'],
'+60 18-973 6328' => ['+60189736328', '018-973 6328'],
'60189736328' => ['+60189736328', '018-973 6328'],
'+60 018-973 6328' => ['+60189736328', '018-973 6328'],
'(018) 973.6328' => ['+60189736328', '018-973 6328'],
'18-973 6328' => ['+60189736328', '018-973 6328'],   // mobile missing its 0
'011-2345 6789' => ['+601123456789', '011-2345 6789'],
'03-1234 5678' => ['+60312345678', '03-1234 5678'],
'082-123456' => ['+6082123456', '082-12 3456'],
'07-123 4567' => ['+6071234567', '07-123 4567'],
// invalid => null, format returns raw
'-', '999999', '012345678901', '0123', '+65 9123 4567', '0012345678'
test_blank_normalizes_to_null:  normalize(''), normalize(null), normalize('  ') === null
test_password_candidates: passwordCandidates('012-345 6789') equals ['0123456789', '+60123456789'] (any order); passwordCandidates('abc') === []
test_rule_accepts_only_canonical: rule passes '+60123456789', fails '0123456789' and '+601234567890'
```

- [ ] **Step 2: Run** `$PHP vendor/bin/phpunit tests/Unit/PhoneTest.php` — expect FAIL (class not found).
- [ ] **Step 3: Implement** `Phone`, the rule and the cast per Interfaces. Parsing: strip everything but digits and a leading `+`; drop leading `+`/`00`; drop `60` prefix only when the remainder is 8–11 digits; prepend `0` if missing and the remainder starts with `1`; then check the Global Constraints lengths. Add the cast to each model's `$casts`/`casts()` for its phone column(s). Point `FreeTrial::normalisePhone` at `Phone::localDigits`.
- [ ] **Step 4: Run** the unit test plus `tests/Feature/FreeTrialTest.php` — expect PASS.

### Task 2: Login accepts any spelling of a phone-number password

**Files:**
- Modify: `app/Http/Controllers/AuthController.php` (`authenticate`, after `Auth::attempt` fails and before `TemporaryPassword::redeem`)
- Modify: `app/Http/Controllers/StaffController.php` — `Hash::make` and the welcome email `password:` use `Phone::localDigits($validated['contact'])`
- Test: `tests/Feature/PhonePasswordLoginTest.php` (copy the setUp of `TemporaryPasswordTest`)

**Interfaces (consumes):** `Phone::passwordCandidates`.

- [ ] **Step 1: Write the failing tests**
  - `test_staff_signs_in_with_phone_typed_with_dashes`: user hash of `0123456789`; POST `/login` with `012-345 6789` → authenticated.
  - `test_staff_signs_in_with_international_spelling`: same hash; `+60 12-345 6789` → authenticated.
  - `test_wrong_number_still_fails`: `012-345 6780` → guest, error on `email`.
  - `test_deactivated_user_cannot_use_phone_spelling`: `deactivated_at` set → guest.
- [ ] **Step 2: Run** — expect the first two FAIL.
- [ ] **Step 3: Implement**: if attempt failed, `$account` exists, `deactivated_at` null, and some candidate passes `Hash::check` against `$account->password` → `Auth::login($account, $remember)` and continue as signed in (also clears a waiting temp password like the normal path).
- [ ] **Step 4: Run** this test and `TemporaryPasswordTest` — expect PASS.

### Task 3: Every form normalises and validates phones

**Files (each: call `Phone::normalizeRequest($request, '<field>')` before `validate`, replace the field rule with `['required'|'nullable', new MalaysianPhone]` + `Phone::MESSAGE`, drop old regex/`max`):**
- `AuthController::store` (`phone`, required)
- `CompanyDetailsController` (`contact`, `whatsapp`, nullable)
- `ProjectController::storeExCompany` (`contact`, required), `storeExStaff` (`contact`, required, keep `unique:subcon_staff,contact`), the update at ~line 266 (`contact`, required)
- `StaffController` store and update (`contact`, required, keep unique rules)
- `SubconPublicController::storeStaff` (required) and `updateStaff` (required, **except** `status_only` keeps `['nullable','string','max:50']` with no phone rule)
- `SystemAdminController` create/update user (`phone`, nullable)
- `app/Http/Requests/ProfileUpdateRequest.php` (`phone`, nullable — normalise in `prepareForValidation`)
- Test: `tests/Feature/PhoneValidationTest.php`

- [ ] **Step 1: Write the failing tests** (sqlite in-memory, schema like `ExecutorCompanyManagementTest` / `SystemAdminCompaniesTest`):
  - `test_company_staff_phone_is_stored_as_e164`: create staff with `012-345 6789` → `company_staff.contact` and `users.phone` are `+60123456789` in the DB.
  - `test_same_number_in_another_spelling_is_rejected`: second staff with `+60 12 345 6789` → `contact` error.
  - `test_foreign_number_is_rejected_with_message`: `+65 9123 4567` → error text equals `Phone::MESSAGE`.
  - `test_blank_optional_whatsapp_saves_null`: company details with `whatsapp` = `''` → saved null, no error.
  - `test_status_only_toggle_keeps_working_with_legacy_phone`: subcon staff row with contact `999999`; `status_only` update → success, contact unchanged.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** the list above.
- [ ] **Step 4: Run** the new test and the whole suite `$PHP vendor/bin/phpunit` — expect PASS (fix any existing test that asserted the old raw phone).

### Task 4: `PhoneInput` on every phone field

**Files:**
- Create: `resources/js/Helpers/phone.js` — `formatPhone(value): string` (same display rules as `Phone::format`; returns input unchanged if not a valid number), `formatPhoneTyping(value): string` (progressive grouping while typing).
- Create: `resources/js/Components/PhoneInput.jsx` — `<input type="tel" inputMode="tel" autoComplete="tel" placeholder="012-345 6789" maxLength={16}>`; props passed through; `onChange(e)` receives the event with `e.target.value` already formatted via `formatPhoneTyping`.
- Modify inputs: `Pages/Admin/Company/Account/Details.jsx:140`, `Pages/Admin/Company/Safety/Employee.jsx:372,551`, `Executor_Project.jsx:390`, `Executor_Staff.jsx:447,680`, `FormExecutorStaff.jsx:99`, `Pages/Admin/System/UserCreate.jsx:22`, `Users.jsx:29` (phone field), `Pages/Auth/Register.jsx:10` (placeholder + formatting), `Pages/Contractor/Components/AddStaffModal.jsx:177`, the contractor staff edit field in `StaffDrawer.jsx` if it has one, `Pages/Profile/Edit.jsx:101,218,225`.
- Modify: `resources/js/Helpers/whatsapp.js` — accept `+60…` and display forms (strip non-digits; leading `0` → `60`; already-`60` untouched).

`formatPhoneTyping` examples (pin these): `'0'→'0'`, `'012'→'012'`, `'0123'→'012-3'`, `'0123456'→'012-345 6'`, `'0123456789'→'012-345 6789'`, `'01123456789'→'011-2345 6789'`, `'+60123456789'→'012-345 6789'`, `'0312345678'→'03-1234 5678'`, `''→''`.

- [ ] **Step 1:** Write the helper and component; replace each input above.
- [ ] **Step 2: Build** `npm run build` — expect success.
- [ ] **Step 3: Manual check** in the browser pane on the profile page: type `0189736328` → shows `018-973 6328`; paste `+60 18-973 6328` → `018-973 6328`; clear → empty; save → reload shows `018-973 6328`; WhatsApp link on Plans opens `wa.me/60189736328`.

### Task 5: Convert existing rows

**Files:**
- Create: `database/migrations/2026_12_14_000001_normalise_phone_numbers.php` — for each of the six columns, `DB::table(...)->whereNotNull(col)->orderBy('id')->chunkById(200, …)`; update a row only when `Phone::normalize` is non-null and differs. `down()` is a no-op.
- Test: `tests/Feature/NormalisePhoneMigrationTest.php` — sqlite tables with rows `0189736328`, `+60 18-973 6328`, `-`, `999999`; after `up()` → first two `+60189736328`, last two unchanged.

- [ ] **Step 1:** Write the test; run — FAIL.
- [ ] **Step 2:** Write the migration; run — PASS.
- [ ] **Step 3:** Full suite `$PHP vendor/bin/phpunit` — PASS.
- [ ] **Step 4:** Stop. Ask the user before running `php artisan migrate` against the database in `.env`.

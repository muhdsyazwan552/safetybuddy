# Malaysian phone number format — design

## Why
Phone fields accept anything (`+60 18-973 6328`, `018-973 6328`, `0189736328`). The same number in two
spellings slips past the "already registered" checks, WhatsApp links can break, and screens look inconsistent.

## Decisions (approved 2026-12-14)
- Malaysian numbers only.
- **Stored** as E.164: `+60189736328`.
- **Shown** in local style: `018-973 6328`, `011-2345 6789`, `03-1234 5678`, `082-12 3456`, `07-123 4567`.
- Accepted input: `012…`, `+6012…`, `6012…`, spaces / dashes / brackets / dots anywhere, `+60 012…`.
  A mobile number missing its leading zero (`12-345 6789`) is accepted too.
- Inputs format as the user types.
- Duplicate checks compare the stored form, so two spellings of one number clash.
- Staff whose password is their phone number can sign in typing it in any accepted spelling.
- Existing rows are converted once by a migration; values that are not a valid Malaysian number are left as they are.

## Rules for a valid number
After cleaning, the local form (with leading 0) must be:
- mobile `01X`: 10 digits, or 11 digits (`011`, `015`);
- landline `03`: 10 digits; `08X` (Sabah/Sarawak): 9 digits; other `0X`: 9 or 10 digits.

## Approaches
1. **Model cast + request normaliser (chosen).** A `MalaysianPhone` Eloquent cast normalises on write and
   formats on read, so every screen, email and PDF shows one style with no per-view work. Controllers normalise
   the input before validation so `unique` rules compare the stored form.
2. Normalise in each controller only, format in each React page. Many touch points (~15 forms, ~50 pages); easy
   to miss one.
3. Store the display form (`018-973 6328`). Simpler to read in the DB, but a format change later means rewriting
   data, and WhatsApp/tel links still need converting.

## Pieces
- `App\Support\Phone`: `normalize()` → E.164 or null, `format()` → local display (raw value if not valid),
  `passwordCandidates()`, `rule()` / message.
- `App\Casts\MalaysianPhone` on `users.phone`, `company.contact`, `company.whatsapp`, `company_staff.contact`,
  `subcon_company.contact`, `subcon_staff.contact`.
- Every controller / form request that writes these fields: normalise first, validate with the Malaysian rule.
  Optional fields stay optional.
- Login: when the password fails and the typed value is a valid Malaysian number, try its other spellings
  (E.164, local digits) against the hash. No other password logic changes.
- `FreeTrial::normalisePhone` reuses `Phone`.
- Frontend: `PhoneInput` component (formats while typing, placeholder `012-345 6789`, `inputMode="tel"`) used on
  every phone input; JS `formatPhone()` shared with `whatsappLink`.
- Migration converting existing rows (up only changes valid numbers; down is a no-op).

## Not doing
- Foreign numbers, a country picker, SMS verification.

## Risk
`.env` points at a remote MySQL. The data migration will not be run against it without the user's go-ahead.

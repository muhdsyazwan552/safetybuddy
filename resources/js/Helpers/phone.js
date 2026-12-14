/** Malaysian phone numbers. Mirrors App\Support\Phone: shown as 018-973 6328. */

function isValidLocal(d) {
    const len = d.length;
    if (d.startsWith('011') || d.startsWith('015')) return len === 10 || len === 11;
    if (d.startsWith('01')) return len === 10;
    if (d.startsWith('03')) return len === 10;
    if (d.startsWith('08')) return len === 9;
    if (/^0[2-9]/.test(d)) return len === 9 || len === 10;
    return false;
}

/** "0189736328", or null when blank or not a valid Malaysian number. */
export function localDigits(raw) {
    raw = String(raw ?? '').trim();
    if (raw === '' || /[A-Za-z]/.test(raw)) return null;

    let digits = raw.replace(/\D/g, '');
    let international = raw.startsWith('+');
    if (!international && digits.startsWith('00')) {
        digits = digits.slice(2);
        international = true;
    }

    let hasCountryCode = false;
    if (digits.startsWith('60') && digits.length - 2 >= 8 && digits.length - 2 <= 11) {
        digits = digits.slice(2);
        hasCountryCode = true;
    } else if (international) {
        return null;
    }

    if (digits === '') return null;
    if (!digits.startsWith('0') && (hasCountryCode || digits.startsWith('1'))) digits = '0' + digits;

    return isValidLocal(digits) ? digits : null;
}

function group(local) {
    const len = local.length;
    if (local.startsWith('01')) return local.slice(0, 3) + '-' + local.slice(3, len - 4) + ' ' + local.slice(-4);
    if (local.startsWith('03')) return '03-' + local.slice(2, 6) + ' ' + local.slice(6);
    if (local.startsWith('08')) return local.slice(0, 3) + '-' + local.slice(3, 5) + ' ' + local.slice(5);
    return local.slice(0, 2) + '-' + local.slice(2, len - 4) + ' ' + local.slice(-4);
}

/** Display form; the value is returned unchanged when it is not a valid number. */
export function formatPhone(value) {
    const local = localDigits(value);
    return local === null ? value : group(local);
}

/** Progressive grouping while typing; never throws away what was typed beyond the max length. */
export function formatPhoneTyping(value) {
    const raw = String(value ?? '');
    let digits = raw.replace(/\D/g, '');
    if (digits === '') return raw.trim() === '+' ? '+' : '';

    // keystroke-by-keystroke "+6" / "+60": keep the plus until the number itself starts
    if (raw.trim().startsWith('+') && (digits === '6' || digits === '60')) return '+' + digits;
    if (raw.trim().startsWith('+') || digits.startsWith('00')) {
        if (digits.startsWith('00')) digits = digits.slice(2);
        if (digits.startsWith('60')) digits = digits.slice(2);
        if (digits !== '' && !digits.startsWith('0')) digits = '0' + digits;
    } else if (digits.startsWith('60') && digits.length > 9 && !digits.startsWith('600')) {
        // pasted "60123456789" without the plus sign
        digits = '0' + digits.slice(2);
    }
    if (digits === '') return '';

    const max = digits.startsWith('011') || digits.startsWith('015') ? 11 : 10;
    digits = digits.slice(0, max);

    const prefix = digits.startsWith('01') || digits.startsWith('08') ? 3 : 2;
    if (digits.length <= prefix) return digits;

    // after the prefix: 03 -> 4 + rest; 08 -> 2 + rest; 01 and other -> 3, or all but the last 4 once long enough
    const rest = digits.slice(prefix);
    let first;
    if (digits.startsWith('03')) first = 4;
    else if (digits.startsWith('08')) first = 2;
    else first = rest.length > 7 ? rest.length - 4 : 3;
    if (rest.length <= first) return digits.slice(0, prefix) + '-' + rest;

    return digits.slice(0, prefix) + '-' + rest.slice(0, first) + ' ' + rest.slice(first);
}

/** Local digits of a phone value, or just its digits when it is not a valid number; for passwords made from the phone. */
export function phonePassword(value) {
    return localDigits(value) ?? String(value ?? '').replace(/\D/g, '');
}

/** True when the query's digits occur in the phone's digits (a +60 / 60 query is compared as local digits). */
export function phoneMatches(phone, query) {
    const q = String(query ?? '').replace(/\D/g, '');
    if (q === '' || phone == null) return false;
    const digits = phonePassword(phone);
    if (digits.includes(q)) return true;
    const t = String(query).trim();
    if (q.startsWith('60') && (t.startsWith('+') || q.length > 9)) return digits.includes('0' + q.slice(2));
    return false;
}

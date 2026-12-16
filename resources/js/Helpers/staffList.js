/** Turn a pasted list (Excel, WhatsApp, typed) into staff rows: one person per line. */
import { localDigits, formatPhone } from './phone.js';

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
const PHONE_LIKE = /^\+?[\d\s\-().]*\d{3}[\d\s\-().]*$/;
/** Column titles people put on the first row of a sheet. */
const HEADER_WORD = /^(no\.?|bil\.?|#|nama|name|full name|nama penuh|telefon|tel\.?|no\.? tel(efon)?|phone|phone no\.?|contact|jawatan|role|position|emel|e-?mail)$/i;
const NUMBERING = /^\(?\d{1,3}[.)]\s*|^\d{1,3}\s+(?=\D)/;

/** A phone-looking run inside free text, e.g. "Ahmad 012-345 6789 Welder". */
const PHONE_IN_TEXT = /(\+?6?0[\d][\d\s-]{6,13}\d)/;

function splitCells(line) {
    // Excel / Sheets copy: tabs only, so a comma inside a cell stays in that cell
    if (line.includes('\t')) return line.split('\t').map((c) => c.trim()).filter(Boolean);
    // typed lists: , ; and | all separate, even mixed in one line
    if (/[;|,]/.test(line)) return line.split(/[;|,]/).map((c) => c.trim()).filter(Boolean);

    // no separator: pull out an email and a phone number, keep the text before as the name and after as the role
    let rest = line;
    const cells = [];
    const email = rest.split(/\s+/).find((w) => EMAIL.test(w));
    if (email) rest = rest.replace(email, ' ');
    const m = rest.match(PHONE_IN_TEXT);
    if (m) {
        const [before, after] = [rest.slice(0, m.index), rest.slice(m.index + m[0].length)];
        cells.push(before.trim(), m[0].trim(), after.trim());
    } else {
        cells.push(rest.trim());
    }
    if (email) cells.push(email);
    return cells.filter(Boolean);
}

/** @returns {{name: string, contact: string, email: string, role: string}[]} */
export function parseStaffList(text) {
    const out = [];
    for (const raw of String(text ?? '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) continue;

        const cells = splitCells(line);
        if (cells.length > 1 && /^\d{1,3}[.)]?$/.test(cells[0])) cells.shift(); // "1" / "1." numbering column

        let contact = '';
        let email = '';
        const words = [];
        for (const c of cells) {
            if (!email && EMAIL.test(c)) email = c;
            else if (!contact && localDigits(c)) contact = formatPhone(c);
            else if (!contact && PHONE_LIKE.test(c)) contact = c; // kept as typed so the row shows what is wrong
            else words.push(c);
        }

        // header row: "Nama", or two or more column titles ("Bil, Nama, Telefon")
        if (!contact && !email && (cells.filter((c) => HEADER_WORD.test(c)).length >= 2 || /^(nama|name|full name|nama penuh)$/i.test(cells[0] || ''))) continue;
        const name = (words[0] || '').replace(NUMBERING, '').trim();
        const role = words.slice(1).join(' ').trim();
        if (!name && !contact && !email) continue;

        out.push({ name, contact, email, role });
    }
    return out;
}

const GREETING = 'Hi, I found you on Safety Buddy and would like to know more about your training package.';

/** wa.me only accepts digits with the country code: +60189736328, 018-973 6328 and 0189736328 all become 60189736328. */
export function whatsappLink(number, text = GREETING) {
    const digits = String(number || '').replace(/\D/g, '');
    const international = digits.startsWith('0') ? '60' + digits.slice(1) : digits;

    return `https://wa.me/${international}?text=${encodeURIComponent(text)}`;
}

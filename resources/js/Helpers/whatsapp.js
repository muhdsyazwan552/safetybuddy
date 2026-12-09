const GREETING = 'Hi, I found you on Safety Buddy and would like to know more about your training package.';

/** wa.me only accepts digits with the country code, so a local number such as 012-345 6789 becomes 60123456789. */
export function whatsappLink(number, text = GREETING) {
    const digits = String(number || '').replace(/\D/g, '').replace(/^0/, '60');

    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

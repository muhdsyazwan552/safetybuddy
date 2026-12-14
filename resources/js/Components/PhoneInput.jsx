import { forwardRef } from 'react';
import { formatPhoneTyping } from '@/Helpers/phone';

/** Malaysian phone field: formats as the user types (012-345 6789). onChange receives the event with a formatted value. */
const PhoneInput = forwardRef(function PhoneInput({ onChange, ...props }, ref) {
    const handleChange = (e) => {
        const formatted = formatPhoneTyping(e.target.value);
        if (formatted !== e.target.value) e.target.value = formatted;
        onChange?.(e);
    };

    return (
        <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="012-345 6789"
            maxLength={16}
            {...props}
            ref={ref}
            onChange={handleChange}
        />
    );
});

export default PhoneInput;

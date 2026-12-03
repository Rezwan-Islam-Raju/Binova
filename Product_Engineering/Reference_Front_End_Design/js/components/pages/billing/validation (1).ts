import type { CheckoutDetails } from './types';

export function validateCheckoutDetails({ phone, country }: CheckoutDetails) {
    if (!/^\+?[0-9 ()-]{6,30}$/.test(phone.trim())) return 'Enter a valid phone number, using digits and an optional +.';
    if (!country.trim()) return 'Add your country. The payment page needs it.';
    return null;
}

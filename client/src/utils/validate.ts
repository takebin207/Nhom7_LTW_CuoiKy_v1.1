import type { FormErrors } from '../types';

export const isEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s);
export const isPhone = (s: string) => /^0\d{9}$/.test(s);
export const isIdCard = (s: string) => /^\d{12}$/.test(s);

export const hasErrors = (errors: FormErrors) => Object.values(errors).some(Boolean);

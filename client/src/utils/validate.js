export const isEmail = (s) => /^\S+@\S+\.\S+$/.test(s);
export const isPhone = (s) => /^0\d{9}$/.test(s);

export const hasErrors = (errors) => Object.values(errors).some(Boolean);

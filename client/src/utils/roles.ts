import type { Role } from '../types';

export const isOwnerRole = (role: Role | undefined) => role === 'owner' || role === 'landlord';

// Trang chinh sau khi dang nhap cua tung vai tro
export const homePath = (role: Role | undefined) => {
  if (role === 'admin') return '/admin';
  return isOwnerRole(role) ? '/owner' : '/tenant';
};

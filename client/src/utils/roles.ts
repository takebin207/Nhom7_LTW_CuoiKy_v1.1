import type { Role } from '../types';

export const isOwnerRole = (role: Role | undefined) => role === 'owner' || role === 'landlord';

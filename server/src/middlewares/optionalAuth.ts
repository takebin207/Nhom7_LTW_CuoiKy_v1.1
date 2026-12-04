import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string };
    const user = await User.findById(payload.id);
    if (user && user.isActive) req.user = user;
  } catch {
    // Khong co token hop le thi van cho phep truy cap danh sach phong cong khai.
  }
  next();
};

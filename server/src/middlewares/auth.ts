import type { Request, Response, NextFunction } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import ApiError from '../utils/ApiError.js';
import User, { type Role } from '../models/User.js';

interface TokenPayload extends JwtPayload {
  id: string;
  role: Role;
}

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) throw new ApiError(401, 'Bạn chưa đăng nhập');

  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET as string) as TokenPayload;
  } catch (err) {
    const msg = (err as Error).name === 'TokenExpiredError' ? 'Phiên đăng nhập đã hết hạn' : 'Token không hợp lệ';
    throw new ApiError(401, msg);
  }

  // lay lai user tu DB de chan tai khoan da bi khoa
  const user = await User.findById(payload.id);
  if (!user || !user.isActive) throw new ApiError(401, 'Tài khoản đã bị khóa hoặc không tồn tại');
  if (!user.isApproved) throw new ApiError(401, 'Tài khoản đang chờ chủ trọ duyệt');

  req.user = user;
  next();
};

// dung sau requireAuth de gioi han role truy cap
export const requireRole =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new ApiError(403, 'Bạn không có quyền thực hiện thao tác này');
    }
    next();
  };

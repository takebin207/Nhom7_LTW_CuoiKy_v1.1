import type { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import ApiError, { type ErrorDetail } from '../utils/ApiError.js';

export const notFound = (req: Request, res: Response) => {
  res.status(404).json({ message: `Không tìm thấy ${req.method} ${req.originalUrl}` });
};

// loi tu mongo driver (duplicate key) va body-parser co them vai truong
interface OtherError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
  type?: string;
}

// express can du 4 tham so (ke ca next) moi nhan day la error handler
export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  let status = 500;
  let message = err.message || 'Lỗi server';
  let errors: ErrorDetail | undefined;

  const other = err as OtherError;

  if (err instanceof ApiError) {
    status = err.status;
    errors = err.errors;
  } else if (err instanceof mongoose.Error.ValidationError) {
    // loi validate cua mongoose -> gom ve dang { field: message }
    status = 400;
    message = 'Dữ liệu không hợp lệ';
    const fieldErrors: Record<string, string> = {};
    Object.keys(err.errors).forEach((key) => {
      fieldErrors[key] = err.errors[key].message;
    });
    errors = fieldErrors;
  } else if (err instanceof mongoose.Error.CastError) {
    status = 404;
    message = 'Không tìm thấy dữ liệu';
  } else if (other.code === 11000) {
    status = 409;
    message = `Dữ liệu bị trùng: ${Object.keys(other.keyValue || {}).join(', ')}`;
  } else if (other.type === 'entity.parse.failed') {
    status = 400;
    message = 'JSON gửi lên không hợp lệ';
  }

  if (status === 500) {
    console.error(err);
    message = 'Lỗi server';
  }

  res.status(status).json({ message, errors });
};

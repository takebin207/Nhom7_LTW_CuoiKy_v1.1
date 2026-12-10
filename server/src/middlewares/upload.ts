import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import ApiError from '../utils/ApiError.js';

const UPLOAD_DIR = path.resolve('uploads');
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const MAX_FILES = 3;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIME.includes(file.mimetype) || !ALLOWED_EXT.includes(ext)) {
    cb(new ApiError(400, 'Chỉ nhận file ảnh định dạng jpg, png hoặc webp', {
      images: 'Chỉ nhận file ảnh jpg, png hoặc webp',
    }));
    return;
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
  },
});

// Middleware boc multer de tra ve loi 400 ro rang khi sai dinh dang, dung luong hoac so luong anh
export const uploadRepairImages = (req: Request, res: Response, next: NextFunction) => {
  upload.array('images', MAX_FILES)(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }

    if (err instanceof ApiError) {
      next(err);
      return;
    }

    if (err instanceof MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(new ApiError(400, 'Mỗi ảnh không được vượt quá 2MB', { images: 'Ảnh vượt quá 2MB' }));
        return;
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        next(new ApiError(400, 'Chỉ được tải lên tối đa 3 ảnh', { images: 'Tối đa 3 ảnh' }));
        return;
      }
      next(new ApiError(400, 'Lỗi tải ảnh lên', { images: err.message }));
      return;
    }

    next(err);
  });
};

import rateLimit from 'express-rate-limit';

// Chong do mat khau: moi IP chi duoc thu dang nhap / dang ky 10 lan trong 15 phut
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  // chi tinh nhung lan that bai, dang nhap dung khong bi tru luot
  skipSuccessfulRequests: true,
  message: { message: 'Bạn thử quá nhiều lần, vui lòng đợi 15 phút rồi thử lại' },
});

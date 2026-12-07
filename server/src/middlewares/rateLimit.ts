import type { Request } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

// Lay IP that cua nguoi dung.
// Tren Render, request di qua Cloudflare roi moi toi server, req.ip luc do la IP cua proxy
// (moi lan mot khac) nen dem so lan sai bi chia nho. Cloudflare luon ghi IP that vao
// header CF-Connecting-IP va ghi de neu nguoi dung tu gui header nay, nen tin duoc.
// Chay o may (khong co Cloudflare) thi dung req.ip nhu binh thuong.
const clientIp = (req: Request) => {
  const cfIp = req.headers['cf-connecting-ip'];
  return (typeof cfIp === 'string' && cfIp) || req.ip || '';
};

// Chong do mat khau: moi IP chi duoc thu dang nhap / dang ky 10 lan trong 15 phut
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  // chi tinh nhung lan that bai, dang nhap dung khong bi tru luot
  skipSuccessfulRequests: true,
  // ipKeyGenerator gom dia chi IPv6 theo dai /56, tranh doi IP lien tuc de lach gioi han
  keyGenerator: (req) => ipKeyGenerator(clientIp(req)),
  message: { message: 'Bạn thử quá nhiều lần, vui lòng đợi 15 phút rồi thử lại' },
});

import nodemailer, { type Transporter } from 'nodemailer';
import ApiError from '../utils/ApiError.js';

interface MailParams {
  to: string;
  tenantName: string;
  roomCode: string;
  month: string;
  total: number;
}

const escapeHtml = (str: string): string =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

let cachedTransporter: Transporter | null = null;

const getTransporter = async (): Promise<Transporter> => {
  if (cachedTransporter) return cachedTransporter;

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    return cachedTransporter;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new ApiError(500, 'Chưa cấu hình SMTP_USER / SMTP_PASS trên server');
  }

  const testAccount = await nodemailer.createTestAccount();
  cachedTransporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
  return cachedTransporter;
};

export const sendRemindEmail = async (data: MailParams): Promise<string> => {
  const transporter = await getTransporter();
  const safeName = escapeHtml(data.tenantName);
  const safeRoom = escapeHtml(data.roomCode);
  const safeMonth = escapeHtml(data.month);
  const money = data.total.toLocaleString('vi-VN') + ' đ';

  const info = await transporter.sendMail({
    from: process.env.SMTP_USER || 'nhatro@gmail.com',
    to: data.to,
    subject: `Nhắc thanh toán tiền trọ tháng ${data.month} - Phòng ${data.roomCode}`,
    html: `
      <p>Chào ${safeName},</p>
      <p>Phòng <b>${safeRoom}</b> còn hóa đơn tháng <b>${safeMonth}</b> chưa thanh toán.</p>
      <p>Số tiền: <b>${money}</b></p>
      <p>Vui lòng thanh toán sớm. Cảm ơn!</p>
    `,
  });

  return nodemailer.getTestMessageUrl(info) || '';
};
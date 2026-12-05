import nodemailer from 'nodemailer';

interface MailParams {
  to: string;
  tenantName: string;
  roomCode: string;
  month: string;
  total: number;
}

export const sendRemindEmail = async (data: MailParams): Promise<string> => {
  let transporter;

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  const money = data.total.toLocaleString('vi-VN') + ' đ';

  const info = await transporter.sendMail({
    from: process.env.SMTP_USER || 'nhatro@gmail.com',
    to: data.to,
    subject: `Nhắc thanh toán tiền trọ tháng ${data.month} - Phòng ${data.roomCode}`,
    html: `
      <p>Chào ${data.tenantName},</p>
      <p>Phòng <b>${data.roomCode}</b> còn hóa đơn tháng <b>${data.month}</b> chưa thanh toán.</p>
      <p>Số tiền: <b>${money}</b></p>
      <p>Vui lòng thanh toán sớm. Cảm ơn!</p>
    `,
  });

  return nodemailer.getTestMessageUrl(info) || '';
};
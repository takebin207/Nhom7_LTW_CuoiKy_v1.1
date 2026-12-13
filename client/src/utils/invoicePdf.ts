import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { Invoice } from '../types';
import { buildVietQrPayload, getBankName, invoiceTransferContent } from './vietqr';

// Chuyen tieng Viet co dau sang khong dau de font mac dinh cua jsPDF hien thi sach, khong loi ky tu
const toAscii = (str: string) =>
  str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');

const fmtVnd = (n: number) => `${Number(n || 0).toLocaleString('en-US')} VND`;

const fmtDateAscii = (iso?: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

export const exportInvoicePdf = async (invoice: Invoice) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const left = 18;
  const right = 192;
  let y = 20;

  // Tieu de
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('HOA DON TIEN PHONG TRO', 105, y, { align: 'center' });
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Ky hoa don: ${invoice.month}   |   Ma HD: ${invoice._id.slice(-8).toUpperCase()}`, 105, y, {
    align: 'center',
  });
  y += 10;

  doc.setDrawColor(180);
  doc.line(left, y, right, y);
  y += 8;

  // Thong tin chung
  doc.setFontSize(10.5);
  const buildingName = toAscii(invoice.room?.building?.name || '-');
  const address = toAscii(invoice.room?.building?.address || '-');
  const roomCode = toAscii(invoice.room?.code || '-');
  const tenantName = toAscii(invoice.tenant?.name || '-');
  const tenantPhone = invoice.tenant?.phone || '-';
  const statusText = invoice.status === 'paid' ? 'DA THANH TOAN' : 'CHUA THANH TOAN';

  doc.text(`Day tro: ${buildingName}`, left, y);
  doc.text(`Trang thai: ${statusText}`, right, y, { align: 'right' });
  y += 6;

  doc.text(`Dia chi: ${address}`, left, y);
  y += 6;

  doc.text(`Phong: ${roomCode}`, left, y);
  doc.text(`Ngay tao: ${fmtDateAscii(invoice.createdAt)}`, right, y, { align: 'right' });
  y += 6;

  doc.text(`Nguoi thue: ${tenantName} (${tenantPhone})`, left, y);
  if (invoice.paidAt) {
    doc.text(`Ngay thu: ${fmtDateAscii(invoice.paidAt)}`, right, y, { align: 'right' });
  }
  y += 10;

  // Header bang chi tiet
  doc.setFillColor(240, 245, 245);
  doc.rect(left, y - 5, right - left, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.text('Khoan muc', left + 2, y);
  doc.text('Chi tiet', left + 55, y);
  doc.text('Thanh tien', right - 2, y, { align: 'right' });
  y += 8;

  doc.setFont('helvetica', 'normal');

  // 1. Tien phong
  doc.text('Tien phong', left + 2, y);
  doc.text(`Thang ${invoice.month}`, left + 55, y);
  doc.text(fmtVnd(invoice.rent), right - 2, y, { align: 'right' });
  y += 7;

  // 2. Tien dien
  const hasTiers = invoice.elec.tiers && invoice.elec.tiers.length > 0;
  doc.text('Tien dien', left + 2, y);
  doc.text(
    `${invoice.elec.old} -> ${invoice.elec.new} (${invoice.elec.used} kWh${hasTiers ? ', bac thang' : ` x ${fmtVnd(invoice.elec.unitPrice)}`})`,
    left + 55,
    y
  );
  doc.text(fmtVnd(invoice.elec.amount), right - 2, y, { align: 'right' });
  y += 6;

  if (hasTiers) {
    doc.setFontSize(9.5);
    doc.setTextColor(90);
    for (const tier of invoice.elec.tiers) {
      const range = tier.to ? `${tier.from}-${tier.to} kWh` : `>${tier.from} kWh`;
      doc.text(`- Bac (${range}): ${tier.used} kWh x ${fmtVnd(tier.price)}`, left + 58, y);
      doc.text(fmtVnd(tier.amount), right - 2, y, { align: 'right' });
      y += 5.5;
    }
    doc.setTextColor(0);
    doc.setFontSize(10.5);
    y += 1.5;
  } else {
    y += 1;
  }

  // 3. Tien nuoc
  doc.text('Tien nuoc', left + 2, y);
  doc.text(
    `${invoice.water.old} -> ${invoice.water.new} (${invoice.water.used} m3 x ${fmtVnd(invoice.water.unitPrice)})`,
    left + 55,
    y
  );
  doc.text(fmtVnd(invoice.water.amount), right - 2, y, { align: 'right' });
  y += 7;

  // 4. Phi dich vu
  doc.text('Phi dich vu', left + 2, y);
  doc.text('Rac, ve sinh, internet...', left + 55, y);
  doc.text(fmtVnd(invoice.serviceFee), right - 2, y, { align: 'right' });
  y += 8;

  doc.line(left, y, right, y);
  y += 8;

  // Tong cong
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('TONG CONG:', left + 2, y);
  doc.text(fmtVnd(invoice.total), right - 2, y, { align: 'right' });
  y += 14;

  // Hoa don chua thu va day tro co tai khoan -> in kem ma QR de quet tu ban giay
  const bank = invoice.room?.building?.bank;
  if (invoice.status === 'unpaid' && bank) {
    const content = invoiceTransferContent(invoice.room?.code || '', invoice.month);
    const payload = buildVietQrPayload({ bin: bank.bin, accountNo: bank.accountNo, amount: invoice.total, content });
    const qrImage = await QRCode.toDataURL(payload, { width: 300, margin: 1 });
    const qrSize = 42;

    doc.addImage(qrImage, 'PNG', left, y - 4, qrSize, qrSize);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Quet ma QR de chuyen khoan', left + qrSize + 6, y + 2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Ngan hang: ${toAscii(getBankName(bank.bin))}`, left + qrSize + 6, y + 9);
    doc.text(`So tai khoan: ${bank.accountNo}`, left + qrSize + 6, y + 15);
    doc.text(`Chu tai khoan: ${toAscii(bank.accountName)}`, left + qrSize + 6, y + 21);
    doc.text(`Noi dung: ${content}`, left + qrSize + 6, y + 27);
    y += qrSize + 6;
  }

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.setTextColor(100);
  doc.text('Cam on quy khach da thanh toan dung han.', 105, y, { align: 'center' });

  const safeRoom = roomCode.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`HoaDon_${safeRoom}_${invoice.month}.pdf`);
};

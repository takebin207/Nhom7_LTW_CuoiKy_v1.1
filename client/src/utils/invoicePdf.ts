import { jsPDF } from 'jspdf';
import type { Invoice } from '../types';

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

export const exportInvoicePdf = (invoice: Invoice) => {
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

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.setTextColor(100);
  doc.text('Cam on quy khach da thanh toan dung han.', 105, y, { align: 'center' });

  const safeRoom = roomCode.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`HoaDon_${safeRoom}_${invoice.month}.pdf`);
};

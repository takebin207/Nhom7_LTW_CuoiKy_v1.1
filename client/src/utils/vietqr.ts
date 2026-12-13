/*
  Tao chuoi ma VietQR (chuan EMVCo cua NAPAS) de nguoi thue quet bang app ngan hang.
  App se tu dien san ngan hang, so tai khoan, so tien va noi dung chuyen khoan.

  Moi truong du lieu co dang: ID (2 so) + do dai (2 so) + gia tri.
  Vd '5303704' = truong 53, dai 03, gia tri '704' (ma tien VND).
*/

// Ma BIN (6 so) cua mot so ngan hang pho bien theo danh sach NAPAS
export const BANKS = [
  { bin: '970436', name: 'Vietcombank' },
  { bin: '970415', name: 'VietinBank' },
  { bin: '970418', name: 'BIDV' },
  { bin: '970405', name: 'Agribank' },
  { bin: '970407', name: 'Techcombank' },
  { bin: '970422', name: 'MB Bank' },
  { bin: '970416', name: 'ACB' },
  { bin: '970432', name: 'VPBank' },
  { bin: '970423', name: 'TPBank' },
  { bin: '970403', name: 'Sacombank' },
  { bin: '970441', name: 'VIB' },
  { bin: '970437', name: 'HDBank' },
  { bin: '970443', name: 'SHB' },
  { bin: '970448', name: 'OCB' },
  { bin: '970426', name: 'MSB' },
];

export const getBankName = (bin: string) => BANKS.find((b) => b.bin === bin)?.name || bin;

// Bo dau tieng Viet, chi giu chu, so va khoang trang (nhieu ngan hang tu choi ky tu dac biet)
export const toPlainText = (str: string) =>
  str
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`;

// CRC-16/CCITT-FALSE (poly 0x1021, gia tri dau 0xFFFF) theo yeu cau cua EMVCo
export const crc16 = (data: string) => {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

interface VietQrInput {
  bin: string;
  accountNo: string;
  amount: number;
  content: string;
}

export const buildVietQrPayload = ({ bin, accountNo, amount, content }: VietQrInput) => {
  // Truong 38: thong tin tai khoan nhan theo NAPAS (GUID + ngan hang/so TK + dich vu chuyen den tai khoan)
  const beneficiary = field('00', bin) + field('01', accountNo);
  const merchantInfo = field('00', 'A000000727') + field('01', beneficiary) + field('02', 'QRIBFTTA');
  const note = toPlainText(content).slice(0, 25);

  const payload =
    field('00', '01') + // phien ban
    field('01', '12') + // 12 = ma dong, dung 1 lan cho 1 so tien cu the
    field('38', merchantInfo) +
    field('53', '704') + // VND
    field('54', String(Math.round(amount))) +
    field('58', 'VN') +
    field('62', field('08', note)) + // noi dung chuyen khoan
    '6304'; // CRC tinh tren ca chuoi, gom ca '6304'

  return payload + crc16(payload);
};

// Noi dung chuyen khoan de chu tro de doi chieu: 'TIEN PHONG A101 T12 2026'
export const invoiceTransferContent = (roomCode: string, month: string) => {
  const [year, mm] = month.split('-');
  return `TIEN PHONG ${roomCode} T${Number(mm)} ${year}`;
};

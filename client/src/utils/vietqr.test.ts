import { describe, expect, it } from 'vitest';
import { buildVietQrPayload, crc16, invoiceTransferContent, toPlainText } from './vietqr';

// Tach chuoi EMVCo thanh { id: gia tri } de kiem tra tung truong
const parse = (s: string) => {
  const out: Record<string, string> = {};
  let i = 0;
  while (i < s.length) {
    const id = s.slice(i, i + 2);
    const len = Number(s.slice(i + 2, i + 4));
    out[id] = s.slice(i + 4, i + 4 + len);
    i += 4 + len;
  }
  return out;
};

describe('crc16', () => {
  it('khop gia tri kiem tra chuan cua CRC-16/CCITT-FALSE', () => {
    expect(crc16('123456789')).toBe('29B1');
  });

  it('luon tra ve 4 ky tu hex in hoa', () => {
    expect(crc16('')).toBe('FFFF');
    expect(crc16('A')).toMatch(/^[0-9A-F]{4}$/);
  });
});

describe('toPlainText', () => {
  it('bo dau tieng Viet va ky tu dac biet', () => {
    expect(toPlainText('Tiền phòng Đức  #A101!')).toBe('Tien phong Duc A101');
  });
});

describe('invoiceTransferContent', () => {
  it('tao noi dung chuyen khoan theo phong va thang', () => {
    expect(invoiceTransferContent('A101', '2026-02')).toBe('TIEN PHONG A101 T2 2026');
  });
});

describe('buildVietQrPayload', () => {
  const payload = buildVietQrPayload({
    bin: '970422',
    accountNo: '0123456789',
    amount: 2874500.4,
    content: 'Tiền phòng A101 T12 2026',
  });
  const f = parse(payload);

  it('co du cac truong bat buoc cua VietQR', () => {
    expect(f['00']).toBe('01');
    expect(f['01']).toBe('12');
    expect(f['53']).toBe('704');
    expect(f['58']).toBe('VN');
    expect(f['54']).toBe('2874500');
  });

  it('truong 38 chua ma NAPAS, BIN va so tai khoan', () => {
    const m = parse(f['38']);
    expect(m['00']).toBe('A000000727');
    expect(m['02']).toBe('QRIBFTTA');
    expect(parse(m['01'])).toEqual({ '00': '970422', '01': '0123456789' });
  });

  it('noi dung khong dau, toi da 25 ky tu', () => {
    const note = parse(f['62'])['08'];
    expect(note).toBe('Tien phong A101 T12 2026');
    const long = parse(parse(buildVietQrPayload({ bin: '970422', accountNo: '1', amount: 1, content: 'x'.repeat(40) }))['62'])['08'];
    expect(long).toHaveLength(25);
  });

  it('4 ky tu cuoi la CRC cua phan truoc no', () => {
    expect(payload.slice(-8, -4)).toBe('6304');
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
  });
});

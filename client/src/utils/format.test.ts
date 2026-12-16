import { describe, expect, it } from 'vitest';
import { formatMonth, maskIdCard } from './format';

describe('maskIdCard', () => {
  it('chi de lo 4 so cuoi', () => {
    expect(maskIdCard('001203000012')).toBe('********0012');
  });

  it('chuoi rong hoac qua ngan giu nguyen', () => {
    expect(maskIdCard(undefined)).toBe('');
    expect(maskIdCard('123')).toBe('123');
  });
});

describe('formatMonth', () => {
  it("doi '2026-02' thanh 'Thang 2/2026'", () => {
    expect(formatMonth('2026-02')).toBe('Tháng 2/2026');
  });
});

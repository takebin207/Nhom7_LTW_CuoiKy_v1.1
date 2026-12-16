import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calcElectricCost, calcInvoice } from '../src/utils/calcInvoice.js';

// Bac thang mau: 0-50 kWh gia 1.800, 51-100 gia 2.300, 101-200 gia 2.800
const tiers = [
  { upTo: 50, price: 1800 },
  { upTo: 100, price: 2300 },
  { upTo: 200, price: 2800 },
];

describe('calcElectricCost', () => {
  it('khong co bac thang thi nhan don gia co dinh', () => {
    const r = calcElectricCost(65, 3500);
    assert.equal(r.amount, 227500);
    assert.deepEqual(r.tiers, []);
  });

  it('65 kWh: 50 so bac 1 + 15 so bac 2', () => {
    const r = calcElectricCost(65, 3500, tiers);
    assert.equal(r.amount, 50 * 1800 + 15 * 2300); // 124.500
    assert.equal(r.tiers.length, 2);
    assert.deepEqual(r.tiers[1], { from: 50, to: 100, used: 15, price: 2300, amount: 34500 });
  });

  it('dung bang moc bac 1 thi khong sang bac 2', () => {
    const r = calcElectricCost(50, 3500, tiers);
    assert.equal(r.amount, 90000);
    assert.equal(r.tiers.length, 1);
  });

  it('vuot bac cao nhat thi phan du tinh theo gia bac cuoi', () => {
    const r = calcElectricCost(250, 3500, tiers);
    assert.equal(r.amount, 50 * 1800 + 50 * 2300 + 100 * 2800 + 50 * 2800);
    assert.equal(r.tiers.at(-1)?.to, null);
    assert.equal(r.tiers.at(-1)?.used, 50);
  });

  it('bac thang nhap lon xon van duoc sap xep theo moc', () => {
    const r = calcElectricCost(65, 3500, [tiers[2], tiers[0], tiers[1]]);
    assert.equal(r.amount, 124500);
  });

  it('bo qua bac khong hop le, neu khong con bac nao thi dung don gia', () => {
    const r = calcElectricCost(10, 3500, [{ upTo: 0, price: 1000 }, { upTo: 50, price: -5 }]);
    assert.equal(r.amount, 35000);
    assert.deepEqual(r.tiers, []);
  });

  it('khong dung dien thi tien dien bang 0', () => {
    assert.equal(calcElectricCost(0, 3500, tiers).amount, 0);
  });
});

describe('calcInvoice', () => {
  const base = {
    rentPrice: 1800000,
    elecOld: 1200,
    elecNew: 1265,
    waterOld: 300,
    waterNew: 304,
    elecPrice: 3500,
    waterPrice: 20000,
    serviceFee: 150000,
  };

  it('tong = tien phong + dien + nuoc + phi dich vu', () => {
    const r = calcInvoice({ ...base, elecTiers: tiers });
    assert.equal(r.elec.used, 65);
    assert.equal(r.elec.amount, 124500);
    assert.equal(r.water.used, 4);
    assert.equal(r.water.amount, 80000);
    assert.equal(r.total, 1800000 + 124500 + 80000 + 150000);
  });

  it('lam tron tien ve so nguyen', () => {
    const r = calcInvoice({ ...base, rentPrice: 1800000.4, waterPrice: 12345.5 });
    assert.equal(r.rent, 1800000);
    assert.equal(r.water.amount, Math.round(4 * 12345.5));
    assert.ok(Number.isInteger(r.total));
  });

  it('chi so dien moi nho hon cu thi bao loi 400', () => {
    assert.throws(() => calcInvoice({ ...base, elecNew: 1100 }), { status: 400 });
  });

  it('chi so nuoc moi nho hon cu thi bao loi 400', () => {
    assert.throws(() => calcInvoice({ ...base, waterNew: 299 }), { status: 400 });
  });
});

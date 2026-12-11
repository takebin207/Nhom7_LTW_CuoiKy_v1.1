import type { ElecTier } from '../models/Building.js';
import type {
  InvoiceElecCharge,
  InvoiceElecTierBreakdown,
  InvoiceWaterCharge,
} from '../models/Invoice.js';
import ApiError from './ApiError.js';

export interface CalcInvoiceInput {
  rentPrice: number;
  elecOld: number;
  elecNew: number;
  waterOld: number;
  waterNew: number;
  elecPrice: number;
  waterPrice: number;
  serviceFee: number;
  elecTiers?: ElecTier[];
}

export interface CalcInvoiceResult {
  rent: number;
  elec: InvoiceElecCharge;
  water: InvoiceWaterCharge;
  serviceFee: number;
  total: number;
}

// Tinh tien dien theo bac thang (neu day tro co cau hinh elecTiers), nguoc lai tinh don gia co dinh
export const calcElectricCost = (
  used: number,
  elecPrice: number,
  elecTiers: ElecTier[] = []
): { amount: number; tiers: InvoiceElecTierBreakdown[] } => {
  const validTiers = elecTiers
    .filter((t) => Number.isFinite(t.upTo) && t.upTo > 0 && Number.isFinite(t.price) && t.price >= 0)
    .sort((a, b) => a.upTo - b.upTo);

  if (validTiers.length === 0) {
    return {
      amount: Math.round(used * elecPrice),
      tiers: [],
    };
  }

  let remaining = used;
  let prevLimit = 0;
  let totalAmount = 0;
  const breakdown: InvoiceElecTierBreakdown[] = [];

  for (const tier of validTiers) {
    if (remaining <= 0) break;
    const capacity = Math.max(0, tier.upTo - prevLimit);
    if (capacity === 0) continue;

    const tierUsed = Math.min(remaining, capacity);
    const tierAmount = Math.round(tierUsed * tier.price);
    breakdown.push({
      from: prevLimit,
      to: tier.upTo,
      used: tierUsed,
      price: tier.price,
      amount: tierAmount,
    });

    totalAmount += tierAmount;
    remaining -= tierUsed;
    prevLimit = tier.upTo;
  }

  // Neu luong dien vuot qua bac cao nhat, tinh phan du theo don gia bac cuoi
  if (remaining > 0) {
    const lastTier = validTiers[validTiers.length - 1];
    const extraAmount = Math.round(remaining * lastTier.price);
    breakdown.push({
      from: prevLimit,
      to: null,
      used: remaining,
      price: lastTier.price,
      amount: extraAmount,
    });
    totalAmount += extraAmount;
  }

  return { amount: totalAmount, tiers: breakdown };
};

export const calcInvoice = (input: CalcInvoiceInput): CalcInvoiceResult => {
  const {
    rentPrice,
    elecOld,
    elecNew,
    waterOld,
    waterNew,
    elecPrice,
    waterPrice,
    serviceFee,
    elecTiers = [],
  } = input;

  if (elecNew < elecOld) {
    throw new ApiError(400, 'Chỉ số điện mới không được nhỏ hơn chỉ số cũ');
  }
  if (waterNew < waterOld) {
    throw new ApiError(400, 'Chỉ số nước mới không được nhỏ hơn chỉ số cũ');
  }

  const elecUsed = elecNew - elecOld;
  const waterUsed = waterNew - waterOld;

  const { amount: elecAmount, tiers } = calcElectricCost(elecUsed, elecPrice, elecTiers);
  const waterAmount = Math.round(waterUsed * waterPrice);
  const rent = Math.round(rentPrice);
  const service = Math.round(serviceFee);
  const total = rent + elecAmount + waterAmount + service;

  return {
    rent,
    elec: {
      old: elecOld,
      new: elecNew,
      used: elecUsed,
      unitPrice: elecPrice,
      amount: elecAmount,
      tiers,
    },
    water: {
      old: waterOld,
      new: waterNew,
      used: waterUsed,
      unitPrice: waterPrice,
      amount: waterAmount,
    },
    serviceFee: service,
    total,
  };
};

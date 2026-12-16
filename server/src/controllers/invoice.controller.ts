import type { Request, Response } from 'express';
import { Types, type QueryFilter } from 'mongoose';
import Building, { type IBuilding } from '../models/Building.js';
import Contract, { type IContract } from '../models/Contract.js';
import Invoice, { type IInvoice, type InvoiceStatus } from '../models/Invoice.js';
import Reading from '../models/Reading.js';
import Room from '../models/Room.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { calcInvoice } from '../utils/calcInvoice.js';
import { escapeRegex, getPaging, pagedResult } from '../utils/pagination.js';

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const getMonthRange = (month: string) => {
  const [year, monthNum] = month.split('-').map(Number);
  const monthStart = new Date(Date.UTC(year, monthNum - 1, 1, 0, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(year, monthNum, 0, 23, 59, 59, 999));
  return { monthStart, monthEnd };
};

// Chon hop dong co hieu luc trong thang can xuat hoa don (bao gom hop dong da ket thuc trong thang do)
const contractForMonthFilter = (
  roomFilter: Types.ObjectId | { $in: Types.ObjectId[] },
  month: string,
): QueryFilter<IContract> => {
  const { monthStart, monthEnd } = getMonthRange(month);
  return {
    room: roomFilter,
    startDate: { $lte: monthEnd },
    $or: [
      { status: 'active' },
      { status: 'ended', endedAt: { $gte: monthStart } },
      { status: 'ended', endedAt: { $exists: false }, endDate: { $gte: monthStart } },
    ],
  };
};

const populateInvoice = [
  {
    path: 'room',
    select: 'code floor area building',
    populate: { path: 'building', select: 'name address owner elecPrice waterPrice serviceFee elecTiers bank' },
  },
  { path: 'tenant', select: 'name email phone idCard' },
  { path: 'contract', select: 'startDate endDate rentPrice deposit status' },
];

interface GenerateBody {
  month?: string;
  building?: string;
  room?: string;
}

// POST /api/invoices/generate { month, building?, room? }  (owner/landlord)
export const generateInvoices = async (req: Request, res: Response) => {
  const body = (req.body || {}) as GenerateBody;
  const month = typeof body.month === 'string' ? body.month.trim() : '';

  if (!MONTH_REGEX.test(month)) {
    throw new ApiError(400, 'Tháng phát hành không hợp lệ (định dạng YYYY-MM)', {
      month: 'Tháng phải có định dạng YYYY-MM',
    });
  }

  const ownerBuildings = await Building.find({ owner: req.user!._id });
  const ownerBuildingMap = new Map<string, IBuilding & { _id: Types.ObjectId }>(
    ownerBuildings.map((b) => [b._id.toString(), b])
  );
  const ownerBuildingIds = ownerBuildings.map((b) => b._id);

  // Che do phat hanh le 1 phong: neu da co hoa don -> tra 409
  if (typeof body.room === 'string' && body.room.trim()) {
    const roomIdStr = body.room.trim();
    if (!Types.ObjectId.isValid(roomIdStr)) {
      throw new ApiError(400, 'Mã phòng không hợp lệ', { room: 'Mã phòng không hợp lệ' });
    }

    const roomDoc = await Room.findOne({
      _id: roomIdStr,
      building: { $in: ownerBuildingIds },
    });
    if (!roomDoc) {
      throw new ApiError(404, 'Không tìm thấy phòng');
    }

    const existing = await Invoice.findOne({ room: roomDoc._id, month });
    if (existing) {
      throw new ApiError(409, `Phòng ${roomDoc.code} đã có hóa đơn tháng ${month}`);
    }

    const contract = await Contract.findOne(contractForMonthFilter(roomDoc._id, month)).sort({
      startDate: -1,
      createdAt: -1,
    });
    if (!contract) {
      throw new ApiError(400, `Phòng ${roomDoc.code} không có hợp đồng hiệu lực trong tháng ${month}`);
    }

    const reading = await Reading.findOne({ room: roomDoc._id, month });
    if (!reading) {
      throw new ApiError(400, `Phòng ${roomDoc.code} chưa nhập chỉ số điện nước tháng ${month}`);
    }

    const building = ownerBuildingMap.get(roomDoc.building.toString());
    if (!building) {
      throw new ApiError(404, 'Không tìm thấy dãy trọ của phòng');
    }

    const calculated = calcInvoice({
      rentPrice: contract.rentPrice,
      elecOld: reading.elecOld,
      elecNew: reading.elecNew,
      waterOld: reading.waterOld,
      waterNew: reading.waterNew,
      elecPrice: building.elecPrice,
      waterPrice: building.waterPrice,
      serviceFee: building.serviceFee,
      elecTiers: building.elecTiers,
    });

    const created = await Invoice.create({
      room: roomDoc._id,
      contract: contract._id,
      tenant: contract.tenant,
      month,
      ...calculated,
      status: 'unpaid',
    });

    await created.populate(populateInvoice);
    res.status(201).json({
      message: `Đã phát hành hóa đơn phòng ${roomDoc.code} tháng ${month}`,
      created: [created],
      skipped: [],
      missingReadings: [],
    });
    return;
  }

  // Che do phat hanh hang loat theo thang (va tuy chon day tro)
  let scopedBuildingIds = ownerBuildingIds;
  if (typeof body.building === 'string' && body.building.trim()) {
    const bIdStr = body.building.trim();
    if (!Types.ObjectId.isValid(bIdStr)) {
      throw new ApiError(400, 'Dãy trọ không hợp lệ', { building: 'Dãy trọ không hợp lệ' });
    }
    if (!ownerBuildingMap.has(bIdStr)) {
      throw new ApiError(404, 'Không tìm thấy dãy trọ');
    }
    scopedBuildingIds = [new Types.ObjectId(bIdStr)];
  }

  const rooms = await Room.find({ building: { $in: scopedBuildingIds } });
  const roomMap = new Map(rooms.map((r) => [r._id.toString(), r]));
  const roomIds = rooms.map((r) => r._id);

  const [matchingContracts, readings, existingInvoices] = await Promise.all([
    Contract.find(contractForMonthFilter({ $in: roomIds }, month)).sort({
      startDate: -1,
      createdAt: -1,
    }),
    Reading.find({ room: { $in: roomIds }, month }),
    Invoice.find({ room: { $in: roomIds }, month }).select('room'),
  ]);

  const contracts = Array.from(
    matchingContracts
      .reduce((map, c) => {
        const key = c.room.toString();
        if (!map.has(key)) map.set(key, c);
        return map;
      }, new Map<string, (typeof matchingContracts)[number]>())
      .values()
  );

  const readingByRoom = new Map(readings.map((rd) => [rd.room.toString(), rd]));
  const existingRoomSet = new Set(existingInvoices.map((inv) => inv.room.toString()));

  const createdIds: Types.ObjectId[] = [];
  const skipped: Array<{ roomId: string; roomCode: string; reason: string }> = [];
  const missingReadings: Array<{ roomId: string; roomCode: string }> = [];

  for (const contract of contracts) {
    const roomIdStr = contract.room.toString();
    const roomDoc = roomMap.get(roomIdStr);
    if (!roomDoc) continue;

    if (existingRoomSet.has(roomIdStr)) {
      skipped.push({
        roomId: roomIdStr,
        roomCode: roomDoc.code,
        reason: 'Đã có hóa đơn tháng này',
      });
      continue;
    }

    const reading = readingByRoom.get(roomIdStr);
    if (!reading) {
      missingReadings.push({
        roomId: roomIdStr,
        roomCode: roomDoc.code,
      });
      continue;
    }

    const building = ownerBuildingMap.get(roomDoc.building.toString());
    if (!building) continue;

    const calculated = calcInvoice({
      rentPrice: contract.rentPrice,
      elecOld: reading.elecOld,
      elecNew: reading.elecNew,
      waterOld: reading.waterOld,
      waterNew: reading.waterNew,
      elecPrice: building.elecPrice,
      waterPrice: building.waterPrice,
      serviceFee: building.serviceFee,
      elecTiers: building.elecTiers,
    });

    const inv = await Invoice.create({
      room: roomDoc._id,
      contract: contract._id,
      tenant: contract.tenant,
      month,
      ...calculated,
      status: 'unpaid',
    });
    createdIds.push(inv._id);
  }

  const created = createdIds.length
    ? await Invoice.find({ _id: { $in: createdIds } }).populate(populateInvoice).sort({ createdAt: -1 })
    : [];

  res.status(created.length > 0 ? 201 : 200).json({
    message:
      created.length > 0
        ? `Đã phát hành ${created.length} hóa đơn tháng ${month}`
        : `Không có hóa đơn mới nào được phát hành cho tháng ${month}`,
    created,
    skipped,
    missingReadings,
  });
};

// GET /api/invoices?month=&status=&building=&q=&page=&limit=
export const getInvoices = async (req: Request, res: Response) => {
  const { page, limit, skip } = getPaging(req.query);
  const filter: QueryFilter<IInvoice> = {};

  if (typeof req.query.month === 'string' && req.query.month.trim()) {
    const month = req.query.month.trim();
    if (!MONTH_REGEX.test(month)) {
      throw new ApiError(400, 'Bộ lọc tháng không hợp lệ (YYYY-MM)');
    }
    filter.month = month;
  }

  if (req.query.status !== undefined && req.query.status !== '') {
    if (req.query.status !== 'unpaid' && req.query.status !== 'paid') {
      throw new ApiError(400, 'Trạng thái hóa đơn không hợp lệ');
    }
    filter.status = req.query.status as InvoiceStatus;
  }

  if (req.user!.role === 'tenant') {
    // Nguoi thue chi thay hoa don cua chinh minh
    filter.tenant = req.user!._id;
  } else {
    const ownerBuildingIds = await Building.find({ owner: req.user!._id }).distinct('_id');
    let scopedBuildingIds = ownerBuildingIds;

    if (typeof req.query.building === 'string' && req.query.building.trim()) {
      const bIdStr = req.query.building.trim();
      if (!Types.ObjectId.isValid(bIdStr)) {
        throw new ApiError(400, 'Dãy trọ không hợp lệ');
      }
      const bId = new Types.ObjectId(bIdStr);
      if (!ownerBuildingIds.some((id) => id.equals(bId))) {
        throw new ApiError(404, 'Không tìm thấy dãy trọ');
      }
      scopedBuildingIds = [bId];
    }

    const roomIds = await Room.find({ building: { $in: scopedBuildingIds } }).distinct('_id');
    filter.room = { $in: roomIds };

    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      const [matchedRoomIds, matchedTenantIds] = await Promise.all([
        Room.find({ _id: { $in: roomIds }, code: regex }).distinct('_id'),
        User.find({
          role: 'tenant',
          $or: [{ name: regex }, { email: regex }, { phone: regex }],
        }).distinct('_id'),
      ]);
      filter.$or = [{ room: { $in: matchedRoomIds } }, { tenant: { $in: matchedTenantIds } }];
    }
  }

  const [items, total] = await Promise.all([
    Invoice.find(filter)
      .populate(populateInvoice)
      .sort({ month: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Invoice.countDocuments(filter),
  ]);

  res.json(pagedResult(items, total, page, limit));
};

// GET /api/invoices/:id  (owner/landlord hoac tenant - chan 403 neu khong phai hoa don cua minh)
export const getInvoiceById = async (req: Request, res: Response) => {
  const invoiceId = req.params.id;
  if (typeof invoiceId !== 'string' || !Types.ObjectId.isValid(invoiceId)) {
    throw new ApiError(404, 'Không tìm thấy hóa đơn');
  }

  const invoice = await Invoice.findById(invoiceId).populate(populateInvoice);
  if (!invoice) {
    throw new ApiError(404, 'Không tìm thấy hóa đơn');
  }

  if (req.user!.role === 'tenant') {
    const tenantId =
      invoice.tenant instanceof Types.ObjectId
        ? invoice.tenant
        : (invoice.tenant as unknown as { _id: Types.ObjectId })._id;

    if (!tenantId.equals(req.user!._id)) {
      throw new ApiError(403, 'Bạn không có quyền xem hóa đơn của phòng khác');
    }
  } else {
    const roomDoc = await Room.findById(invoice.room).select('building');
    if (!roomDoc) {
      throw new ApiError(404, 'Không tìm thấy phòng của hóa đơn này');
    }
    const building = await Building.findOne({ _id: roomDoc.building, owner: req.user!._id }).select('_id');
    if (!building) {
      throw new ApiError(403, 'Bạn không có quyền xem hóa đơn của dãy trọ khác');
    }
  }

  res.json(invoice);
};

// PATCH /api/invoices/:id/pay  (owner/landlord danh dau da thu tien)
export const markInvoicePaid = async (req: Request, res: Response) => {
  const invoiceId = req.params.id;
  if (typeof invoiceId !== 'string' || !Types.ObjectId.isValid(invoiceId)) {
    throw new ApiError(404, 'Không tìm thấy hóa đơn');
  }

  const invoice = await Invoice.findById(invoiceId);
  if (!invoice) {
    throw new ApiError(404, 'Không tìm thấy hóa đơn');
  }

  const roomDoc = await Room.findById(invoice.room).select('building');
  if (!roomDoc) {
    throw new ApiError(404, 'Không tìm thấy phòng của hóa đơn này');
  }

  const building = await Building.findOne({ _id: roomDoc.building, owner: req.user!._id }).select('_id');
  if (!building) {
    throw new ApiError(403, 'Bạn không có quyền cập nhật hóa đơn của dãy trọ khác');
  }

  if (invoice.status === 'paid') {
    throw new ApiError(400, 'Hóa đơn này đã được thanh toán trước đó');
  }

  invoice.status = 'paid';
  invoice.paidAt = new Date();
  await invoice.save();

  await invoice.populate(populateInvoice);
  res.json(invoice);
};

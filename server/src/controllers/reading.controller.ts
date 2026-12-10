import type { Request, Response } from 'express';
import mongoose, { Types } from 'mongoose';
import Building from '../models/Building.js';
import Room from '../models/Room.js';
import Reading from '../models/Reading.js';
import ApiError from '../utils/ApiError.js';

interface BulkReadingItem {
  room?: string;
  elecOld?: unknown;
  elecNew?: unknown;
  waterOld?: unknown;
  waterNew?: unknown;
}

interface ReadingRowError {
  room: string;
  field: string;
  message: string;
}

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const getPrevMonth = (month: string) => {
  const [yearStr, monthStr] = month.split('-');
  let year = Number(yearStr);
  let m = Number(monthStr) - 1;
  if (m === 0) {
    m = 12;
    year -= 1;
  }
  return `${year}-${String(m).padStart(2, '0')}`;
};

// Lay danh sach cac roomId da phat hanh hoa don trong thang (tranh sua chi so sau khi xuat hoa don)
const getInvoicedRoomIds = async (roomIds: Types.ObjectId[], month: string): Promise<Set<string>> => {
  const db = mongoose.connection.db;
  if (!db || roomIds.length === 0) return new Set();

  const existingInvoices = await db
    .collection('invoices')
    .find({ month, room: { $in: roomIds } }, { projection: { room: 1 } })
    .toArray();

  return new Set(existingInvoices.map((inv) => String(inv.room)));
};

const parseNonNegativeNumber = (value: unknown): number | null => {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
};

// GET /api/readings?month=&building=
export const getReadings = async (req: Request, res: Response) => {
  const month = typeof req.query.month === 'string' && req.query.month.trim()
    ? req.query.month.trim()
    : getCurrentMonth();

  if (!MONTH_REGEX.test(month)) {
    throw new ApiError(400, 'Tháng không hợp lệ (định dạng YYYY-MM)');
  }

  const ownerBuildings = await Building.find({ owner: req.user!._id }).select('_id');
  const ownerBuildingIds = ownerBuildings.map((b) => b._id);

  let buildingFilter: Types.ObjectId | { $in: Types.ObjectId[] } = { $in: ownerBuildingIds };
  const requestedBuilding = req.query.building;
  if (typeof requestedBuilding === 'string' && requestedBuilding.trim()) {
    if (!Types.ObjectId.isValid(requestedBuilding)) {
      throw new ApiError(400, 'Dãy trọ không hợp lệ');
    }
    const buildingId = new Types.ObjectId(requestedBuilding);
    if (!ownerBuildingIds.some((id) => id.equals(buildingId))) {
      throw new ApiError(404, 'Không tìm thấy dãy trọ');
    }
    buildingFilter = buildingId;
  }

  // Chi lay cac phong dang thue de nhap chi so dien nuoc
  const rooms = await Room.find({ building: buildingFilter, status: 'rented' })
    .populate('building', 'name')
    .sort({ code: 1 });

  const roomIds = rooms.map((r) => r._id);
  const prevMonth = getPrevMonth(month);

  const [currentReadings, prevReadings, invoicedRoomIds] = await Promise.all([
    Reading.find({ room: { $in: roomIds }, month }),
    Reading.find({ room: { $in: roomIds }, month: prevMonth }),
    getInvoicedRoomIds(roomIds, month),
  ]);

  const currentMap = new Map(currentReadings.map((r) => [String(r.room), r]));
  const prevMap = new Map(prevReadings.map((r) => [String(r.room), r]));

  const rows = rooms.map((room) => {
    const id = String(room._id);
    const current = currentMap.get(id);
    const prev = prevMap.get(id);

    return {
      room,
      month,
      elecOld: current ? current.elecOld : prev ? prev.elecNew : 0,
      elecNew: current ? current.elecNew : null,
      waterOld: current ? current.waterOld : prev ? prev.waterNew : 0,
      waterNew: current ? current.waterNew : null,
      hasInvoice: invoicedRoomIds.has(id),
      saved: Boolean(current),
    };
  });

  res.json(rows);
};

// POST /api/readings/bulk
export const bulkSaveReadings = async (req: Request, res: Response) => {
  const month = typeof req.body?.month === 'string' ? req.body.month.trim() : '';
  const items: BulkReadingItem[] = Array.isArray(req.body?.items) ? req.body.items : [];

  if (!MONTH_REGEX.test(month)) {
    throw new ApiError(400, 'Tháng không hợp lệ (định dạng YYYY-MM)');
  }
  if (items.length === 0) {
    throw new ApiError(400, 'Danh sách chỉ số không được trống');
  }

  const ownerBuildings = await Building.find({ owner: req.user!._id }).select('_id');
  const ownerBuildingIds = ownerBuildings.map((b) => b._id);
  const validRoomIds = new Set(
    (await Room.find({ building: { $in: ownerBuildingIds } }).select('_id')).map((r) => String(r._id))
  );

  const requestedRoomIds = items
    .map((item) => (typeof item.room === 'string' && Types.ObjectId.isValid(item.room) ? new Types.ObjectId(item.room) : null))
    .filter((id): id is Types.ObjectId => id !== null);

  const invoicedRoomIds = await getInvoicedRoomIds(requestedRoomIds, month);

  const rowErrors: ReadingRowError[] = [];
  const validItems: {
    room: string;
    elecOld: number;
    elecNew: number;
    waterOld: number;
    waterNew: number;
  }[] = [];

  for (const item of items) {
    const roomId = typeof item.room === 'string' ? item.room : '';
    if (!roomId || !Types.ObjectId.isValid(roomId) || !validRoomIds.has(roomId)) {
      rowErrors.push({ room: roomId || 'unknown', field: 'room', message: 'Phòng không hợp lệ' });
      continue;
    }

    if (invoicedRoomIds.has(roomId)) {
      rowErrors.push({
        room: roomId,
        field: 'elecNew',
        message: 'Tháng này đã phát hành hóa đơn, không thể sửa chỉ số',
      });
      continue;
    }

    const elecOld = parseNonNegativeNumber(item.elecOld);
    const elecNew = parseNonNegativeNumber(item.elecNew);
    const waterOld = parseNonNegativeNumber(item.waterOld);
    const waterNew = parseNonNegativeNumber(item.waterNew);

    if (elecOld === null) rowErrors.push({ room: roomId, field: 'elecOld', message: 'Chỉ số điện cũ phải là số >= 0' });
    if (elecNew === null) rowErrors.push({ room: roomId, field: 'elecNew', message: 'Chỉ số điện mới phải là số >= 0' });
    if (waterOld === null) rowErrors.push({ room: roomId, field: 'waterOld', message: 'Chỉ số nước cũ phải là số >= 0' });
    if (waterNew === null) rowErrors.push({ room: roomId, field: 'waterNew', message: 'Chỉ số nước mới phải là số >= 0' });

    if (elecOld !== null && elecNew !== null && elecNew < elecOld) {
      rowErrors.push({ room: roomId, field: 'elecNew', message: 'Chỉ số điện mới phải >= chỉ số cũ' });
    }
    if (waterOld !== null && waterNew !== null && waterNew < waterOld) {
      rowErrors.push({ room: roomId, field: 'waterNew', message: 'Chỉ số nước mới phải >= chỉ số cũ' });
    }

    if (elecOld !== null && elecNew !== null && waterOld !== null && waterNew !== null && elecNew >= elecOld && waterNew >= waterOld) {
      validItems.push({ room: roomId, elecOld, elecNew, waterOld, waterNew });
    }
  }

  // Neu co bat ky dong nao sai thi khong luu dong nao va tra 400 kem mang loi tung dong
  if (rowErrors.length > 0) {
    throw new ApiError(400, 'Có dòng chỉ số chưa hợp lệ, vui lòng kiểm tra lại', rowErrors);
  }

  for (const item of validItems) {
    await Reading.findOneAndUpdate(
      { room: item.room, month },
      {
        room: item.room,
        month,
        elecOld: item.elecOld,
        elecNew: item.elecNew,
        waterOld: item.waterOld,
        waterNew: item.waterNew,
      },
      { upsert: true, new: true, runValidators: true }
    );
  }

  res.json({ message: `Đã lưu chỉ số cho ${validItems.length} phòng`, count: validItems.length });
};

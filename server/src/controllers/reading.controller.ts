import type { Request, Response } from 'express';
import mongoose, { Types } from 'mongoose';
import Building from '../models/Building.js';
import Contract from '../models/Contract.js';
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

  // Lay cac phong dang thue, hoac co hop dong ket thuc trong thang, hoac da co chi so thang nay
  const [yearNum, monthNum] = month.split('-').map(Number);
  const startOfMonth = new Date(Date.UTC(yearNum, monthNum - 1, 1));
  const startOfNextMonth = new Date(Date.UTC(yearNum, monthNum, 1));

  const buildingRoomIds = await Room.find({ building: buildingFilter }).distinct('_id');
  const [endedRoomIds, existingReadingRoomIds] = await Promise.all([
    Contract.find({
      room: { $in: buildingRoomIds },
      status: 'ended',
      endedAt: { $gte: startOfMonth, $lt: startOfNextMonth },
    }).distinct('room'),
    Reading.find({
      room: { $in: buildingRoomIds },
      month,
    }).distinct('room'),
  ]);

  const rooms = await Room.find({
    building: buildingFilter,
    $or: [
      { status: 'rented' },
      { _id: { $in: [...endedRoomIds, ...existingReadingRoomIds] } },
    ],
  })
    .populate('building', 'name')
    .sort({ code: 1 });

  const roomIds = rooms.map((r) => r._id);

  const [currentReadings, prevReadings, invoicedRoomIds] = await Promise.all([
    Reading.find({ room: { $in: roomIds }, month }),
    // Lay lan ghi gan nhat truoc thang dang xem (tranh bi ve 0 neu bi sot 1 thang)
    Reading.find({ room: { $in: roomIds }, month: { $lt: month } }).sort({ month: -1 }),
    getInvoicedRoomIds(roomIds, month),
  ]);

  const currentMap = new Map(currentReadings.map((r) => [String(r.room), r]));
  const prevMap = new Map<string, (typeof prevReadings)[number]>();
  for (const reading of prevReadings) {
    const key = String(reading.room);
    if (!prevMap.has(key)) {
      prevMap.set(key, reading);
    }
  }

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

  // Tim ban ghi chi so gan nhat phia sau thang dang luu cho tung phong
  const nextReadingsList = await Reading.find({
    room: { $in: requestedRoomIds },
    month: { $gt: month },
  }).sort({ month: 1 });

  const nextReadingMap = new Map<string, (typeof nextReadingsList)[number]>();
  for (const reading of nextReadingsList) {
    const key = String(reading.room);
    if (!nextReadingMap.has(key)) {
      nextReadingMap.set(key, reading);
    }
  }

  // Kiem tra cac thang sau do da phat hanh hoa don chua
  const db = mongoose.connection.db;
  const nextInvoicedSet = new Set<string>();
  if (db && nextReadingMap.size > 0) {
    const nextConditions = Array.from(nextReadingMap.values()).map((r) => ({
      room: r.room,
      month: r.month,
    }));
    const nextInvoices = await db
      .collection('invoices')
      .find({ $or: nextConditions }, { projection: { room: 1 } })
      .toArray();
    for (const inv of nextInvoices) {
      nextInvoicedSet.add(String(inv.room));
    }
  }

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

    // Neu co ban ghi o thang ke tiep, kiem tra va tranh lam sai chi so/hoa don thang sau
    const nextReading = nextReadingMap.get(roomId);
    let nextConflict = false;
    if (nextReading && elecNew !== null && waterNew !== null) {
      const changedNextOld = nextReading.elecOld !== elecNew || nextReading.waterOld !== waterNew;
      if (changedNextOld && nextInvoicedSet.has(roomId)) {
        if (nextReading.elecOld !== elecNew) {
          rowErrors.push({
            room: roomId,
            field: 'elecNew',
            message: `Tháng sau (${nextReading.month}) đã có hóa đơn, không thể sửa điện mới`,
          });
        }
        if (nextReading.waterOld !== waterNew) {
          rowErrors.push({
            room: roomId,
            field: 'waterNew',
            message: `Tháng sau (${nextReading.month}) đã có hóa đơn, không thể sửa nước mới`,
          });
        }
        nextConflict = true;
      } else {
        if (elecNew > nextReading.elecNew) {
          rowErrors.push({
            room: roomId,
            field: 'elecNew',
            message: `Điện mới không được vượt quá điện mới tháng sau (${nextReading.month}: ${nextReading.elecNew})`,
          });
          nextConflict = true;
        }
        if (waterNew > nextReading.waterNew) {
          rowErrors.push({
            room: roomId,
            field: 'waterNew',
            message: `Nước mới không được vượt quá nước mới tháng sau (${nextReading.month}: ${nextReading.waterNew})`,
          });
          nextConflict = true;
        }
      }
    }

    if (
      !nextConflict &&
      elecOld !== null &&
      elecNew !== null &&
      waterOld !== null &&
      waterNew !== null &&
      elecNew >= elecOld &&
      waterNew >= waterOld
    ) {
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

    // Dong bo chi so cu cua thang ke tiep neu da co ban ghi
    const nextReading = nextReadingMap.get(item.room);
    if (nextReading && (nextReading.elecOld !== item.elecNew || nextReading.waterOld !== item.waterNew)) {
      nextReading.elecOld = item.elecNew;
      nextReading.waterOld = item.waterNew;
      await nextReading.save();
    }
  }

  res.json({ message: `Đã lưu chỉ số cho ${validItems.length} phòng`, count: validItems.length });
};

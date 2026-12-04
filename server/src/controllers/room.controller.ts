import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import Building from '../models/Building.js';
import Room, { type IRoom } from '../models/Room.js';
import ApiError from '../utils/ApiError.js';
import { getPaging, pagedResult } from '../utils/pagination.js';

interface StoredRoom extends Record<string, unknown> {
  _id: Types.ObjectId;
  building?: Types.ObjectId;
  property?: Types.ObjectId;
  code?: string;
  roomNumber?: string;
  price?: number;
  area?: number;
  floor?: number;
  maxPeople?: number;
  maxOccupants?: number;
  status?: string;
  description?: string;
  images?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

interface StoredBuilding extends Record<string, unknown> {
  _id: Types.ObjectId;
  name?: string;
  title?: string;
  address?: string;
}

const getDatabase = () => {
  const db = Room.db.db;
  if (!db) throw new ApiError(500, 'MongoDB chưa kết nối');
  return db;
};

const normalizeStatus = (status: string | undefined): IRoom['status'] => {
  if (status === 'available') return 'empty';
  if (status === 'occupied') return 'rented';
  if (status === 'empty' || status === 'rented' || status === 'repairing') return status;
  throw new ApiError(500, 'Trạng thái phòng trong MongoDB không hợp lệ');
};

const normalizeRooms = async (rooms: StoredRoom[]) => {
  const db = getDatabase();
  const buildingIds = rooms.flatMap((room) => room.building ? [room.building] : []);
  const propertyIds = rooms.flatMap((room) => room.property ? [room.property] : []);
  const [buildings, properties] = await Promise.all([
    buildingIds.length
      ? db.collection<StoredBuilding>('buildings').find({ _id: { $in: buildingIds } }).toArray()
      : Promise.resolve([]),
    propertyIds.length
      ? db.collection<StoredBuilding>('properties').find({ _id: { $in: propertyIds } }).toArray()
      : Promise.resolve([]),
  ]);
  const buildingById = new Map(buildings.map((building) => [building._id.toString(), building]));
  const propertyById = new Map(properties.map((property) => [property._id.toString(), property]));

  return rooms.map((room) => {
    const building = room.building ? buildingById.get(room.building.toString()) : undefined;
    const property = room.property ? propertyById.get(room.property.toString()) : undefined;
    if (!building && !property) throw new ApiError(500, 'Không tìm thấy dãy trọ của phòng trong MongoDB');

    const name = building?.name || property?.title || property?.name;
    const address = building?.address || property?.address;
    if (!name || !address) throw new ApiError(500, 'Thông tin dãy trọ trong MongoDB chưa đầy đủ');

    const code = room.code || room.roomNumber;
    if (!code || typeof room.price !== 'number' || typeof room.area !== 'number' || typeof room.floor !== 'number') {
      throw new ApiError(500, 'Thông tin phòng trong MongoDB chưa đầy đủ');
    }

    return {
      _id: room._id.toString(),
      building: {
        _id: (building || property)!._id.toString(),
        name,
        address,
        elecPrice: typeof building?.elecPrice === 'number' ? building.elecPrice : 0,
        waterPrice: typeof building?.waterPrice === 'number' ? building.waterPrice : 0,
        serviceFee: typeof building?.serviceFee === 'number' ? building.serviceFee : 0,
        elecTiers: Array.isArray(building?.elecTiers) ? building.elecTiers : [],
      },
      code,
      price: room.price,
      area: room.area,
      floor: room.floor,
      maxPeople: room.maxPeople ?? room.maxOccupants ?? 2,
      status: normalizeStatus(room.status),
      description: room.description || '',
      images: room.images || [],
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    };
  });
};

export const getRooms = async (req: Request, res: Response) => {
  const { page, limit, skip } = getPaging(req.query);
  const filter: Record<string, unknown> = {};

  if (req.user?.role === 'owner') {
    if (typeof req.query.building === 'string' && Types.ObjectId.isValid(req.query.building)) {
      const building = await Building.findOne({ _id: req.query.building, owner: req.user._id });
      if (building) filter.building = building._id;
      else filter.building = new Types.ObjectId();
    } else {
      const buildings = await Building.find({ owner: req.user._id }).select('_id');
      filter.building = { $in: buildings.map((building) => building._id) };
    }
    if (typeof req.query.status === 'string' && req.query.status) {
      const statuses = req.query.status.split(',').filter((status) => ['empty', 'rented', 'repairing'].includes(status));
      if (statuses.length) filter.status = { $in: statuses };
    }
  } else {
    filter.status = { $in: ['empty', 'available'] };
  }

  for (const [queryName, field] of [['minPrice', 'price'], ['maxPrice', 'price'], ['minArea', 'area'], ['maxArea', 'area']]) {
    const rawValue = req.query[queryName];
    if (typeof rawValue === 'string' && rawValue.trim()) {
      const value = Number(rawValue);
      if (Number.isFinite(value)) {
        const range = (filter[field] as Record<string, number> | undefined) || {};
        range[queryName.startsWith('min') ? '$gte' : '$lte'] = value;
        filter[field] = range;
      }
    }
  }

  const collection = getDatabase().collection<StoredRoom>('rooms');
  const [items, total] = await Promise.all([
    collection.find(filter).sort({ code: 1 }).skip(skip).limit(limit).toArray(),
    collection.countDocuments(filter),
  ]);
  res.json(pagedResult(await normalizeRooms(items), total, page, limit));
};

export const getRoomById = async (req: Request, res: Response) => {
  const roomId = req.params.id;
  if (typeof roomId !== 'string' || !Types.ObjectId.isValid(roomId)) {
    throw new ApiError(404, 'Không tìm thấy phòng trống');
  }
  const room = await getDatabase().collection<StoredRoom>('rooms').findOne({
    _id: new Types.ObjectId(roomId),
    status: { $in: ['empty', 'available'] },
  });
  if (!room) throw new ApiError(404, 'Không tìm thấy phòng trống');
  res.json((await normalizeRooms([room]))[0]);
};

const validateRoom = (body: Record<string, unknown>) => {
  const errors: Record<string, string> = {};
  if (typeof body.building !== 'string') errors.building = 'Vui lòng chọn dãy trọ';
  if (!body.code || !String(body.code).trim()) errors.code = 'Vui lòng nhập mã phòng';
  for (const field of ['price', 'area', 'floor', 'maxPeople'] as const) {
    const value = body[field];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < (field === 'maxPeople' ? 1 : 0)) {
      errors[field] = 'Giá trị không hợp lệ';
    }
  }
  return errors;
};

export const createRoom = async (req: Request, res: Response) => {
  const body = req.body || {};
  const errors = validateRoom(body);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);
  const building = await Building.findOne({ _id: body.building, owner: req.user!._id });
  if (!building) throw new ApiError(404, 'Không tìm thấy dãy trọ');
  const room = await Room.create({ ...body, status: 'empty' });
  res.status(201).json(room);
};

export const updateRoom = async (req: Request, res: Response) => {
  const room = await Room.findById(req.params.id).populate<{ building: { owner: Types.ObjectId } }>('building');
  if (!room || room.building.owner.toString() !== req.user!._id.toString()) throw new ApiError(404, 'Không tìm thấy phòng');
  const body = req.body || {};

  if (body.status !== undefined && body.status !== room.status) {
    throw new ApiError(400, 'Trạng thái phòng do hợp đồng và sửa chữa quản lý');
  }
  if (body.building !== undefined) {
    const building = await Building.findOne({ _id: body.building, owner: req.user!._id });
    if (!building) throw new ApiError(404, 'Không tìm thấy dãy trọ');
  }

  for (const field of ['code', 'price', 'area', 'floor', 'maxPeople', 'description', 'images', 'building'] as const) {
    if (body[field] !== undefined) (room as unknown as Record<string, unknown>)[field] = body[field];
  }
  await room.save();
  res.json(await room.populate('building'));
};

export const deleteRoom = async (req: Request, res: Response) => {
  const room = await Room.findById(req.params.id).populate<{ building: { owner: Types.ObjectId } }>('building');
  if (!room || room.building.owner.toString() !== req.user!._id.toString()) throw new ApiError(404, 'Không tìm thấy phòng');
  if (room.status === 'rented') throw new ApiError(400, 'Không thể xóa phòng đang thuê');
  await room.deleteOne();
  res.json({ message: 'Đã xóa phòng' });
};

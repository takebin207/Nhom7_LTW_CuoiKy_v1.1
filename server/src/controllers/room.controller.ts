import type { Request, Response } from 'express';
import { Types, type RootFilterQuery } from 'mongoose';
import Building from '../models/Building.js';
import Room, { type IRoom, type RoomStatus } from '../models/Room.js';
import ApiError from '../utils/ApiError.js';
import { getPaging, pagedResult } from '../utils/pagination.js';

type RoomRange = { $gte?: number; $lte?: number };

const parseRangeValue = (value: unknown, field: string) => {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ApiError(400, `Bộ lọc ${field} không hợp lệ`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) throw new ApiError(400, `Bộ lọc ${field} phải là số không âm`);
  return parsed;
};

const parseStatuses = (value: unknown): RoomStatus[] | undefined => {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string') throw new ApiError(400, 'Bộ lọc trạng thái không hợp lệ');

  const statuses = value.split(',').map((status) => status.trim());
  const allowed: RoomStatus[] = ['empty', 'rented', 'repairing'];
  if (!statuses.length || statuses.some((status) => !allowed.includes(status as RoomStatus))) {
    throw new ApiError(400, 'Trạng thái phòng không hợp lệ');
  }
  return statuses as RoomStatus[];
};

export const getRooms = async (req: Request, res: Response) => {
  const { page, limit, skip } = getPaging(req.query);
  const filter: RootFilterQuery<IRoom> = {};

  if (req.user && ['owner', 'landlord'].includes(req.user.role)) {
    const ownerBuildings = await Building.find({ owner: req.user._id }).select('_id');
    const ownerBuildingIds = ownerBuildings.map((building) => building._id);
    const requestedBuilding = req.query.building;

    if (requestedBuilding !== undefined) {
      if (typeof requestedBuilding !== 'string' || !Types.ObjectId.isValid(requestedBuilding)) {
        throw new ApiError(400, 'Dãy trọ không hợp lệ');
      }
      const buildingId = new Types.ObjectId(requestedBuilding);
      if (!ownerBuildingIds.some((id) => id.equals(buildingId))) throw new ApiError(404, 'Không tìm thấy dãy trọ');
      filter.building = buildingId;
    } else {
      filter.building = { $in: ownerBuildingIds };
    }

    const statuses = parseStatuses(req.query.status);
    if (statuses) filter.status = { $in: statuses };
  } else {
    filter.status = { $in: ['empty'] };
  }

  const ranges: { price?: RoomRange; area?: RoomRange } = {};
  const minPrice = parseRangeValue(req.query.minPrice, 'minPrice');
  const maxPrice = parseRangeValue(req.query.maxPrice, 'maxPrice');
  const minArea = parseRangeValue(req.query.minArea, 'minArea');
  const maxArea = parseRangeValue(req.query.maxArea, 'maxArea');

  if (minPrice !== undefined) ranges.price = { ...ranges.price, $gte: minPrice };
  if (maxPrice !== undefined) ranges.price = { ...ranges.price, $lte: maxPrice };
  if (minArea !== undefined) ranges.area = { ...ranges.area, $gte: minArea };
  if (maxArea !== undefined) ranges.area = { ...ranges.area, $lte: maxArea };
  if (ranges.price) filter.price = ranges.price;
  if (ranges.area) filter.area = ranges.area;

  const [items, total] = await Promise.all([
    Room.find(filter).populate('building').sort({ code: 1 }).skip(skip).limit(limit),
    Room.countDocuments(filter),
  ]);
  res.json(pagedResult(items, total, page, limit));
};

export const getRoomById = async (req: Request, res: Response) => {
  const roomId = req.params.id;
  if (typeof roomId !== 'string' || !Types.ObjectId.isValid(roomId)) {
    throw new ApiError(404, 'Không tìm thấy phòng trống');
  }
  const room = await Room.findOne({ _id: roomId, status: 'empty' }).populate('building');
  if (!room) throw new ApiError(404, 'Không tìm thấy phòng trống');
  res.json(room);
};

const validateRoom = (body: Record<string, unknown>) => {
  const errors: Record<string, string> = {};
  if (typeof body.building !== 'string' || !Types.ObjectId.isValid(body.building)) {
    errors.building = 'Vui lòng chọn dãy trọ hợp lệ';
  }
  if (!body.code || typeof body.code !== 'string' || !body.code.trim()) errors.code = 'Vui lòng nhập mã phòng';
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
  res.status(201).json(await room.populate('building'));
};

interface RoomUpdateBody {
  building?: string;
  code?: string;
  price?: number;
  area?: number;
  floor?: number;
  maxPeople?: number;
  status?: RoomStatus;
  description?: string;
  images?: string[];
}

export const updateRoom = async (req: Request, res: Response) => {
  const roomId = req.params.id;
  if (typeof roomId !== 'string' || !Types.ObjectId.isValid(roomId)) throw new ApiError(404, 'Không tìm thấy phòng');

  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Không tìm thấy phòng');
  const ownerBuilding = await Building.findOne({ _id: room.building, owner: req.user!._id }).select('_id');
  if (!ownerBuilding) throw new ApiError(404, 'Không tìm thấy phòng');

  const body: RoomUpdateBody = req.body || {};
  if (body.status !== undefined && body.status !== room.status) {
    throw new ApiError(400, 'Trạng thái phòng do hợp đồng và sửa chữa quản lý');
  }
  if (body.building !== undefined) {
    if (!Types.ObjectId.isValid(body.building)) throw new ApiError(400, 'Dãy trọ không hợp lệ');
    const building = await Building.findOne({ _id: body.building, owner: req.user!._id }).select('_id');
    if (!building) throw new ApiError(404, 'Không tìm thấy dãy trọ');
    room.building = building._id;
  }

  if (body.code !== undefined) room.code = body.code;
  if (body.price !== undefined) room.price = body.price;
  if (body.area !== undefined) room.area = body.area;
  if (body.floor !== undefined) room.floor = body.floor;
  if (body.maxPeople !== undefined) room.maxPeople = body.maxPeople;
  if (body.description !== undefined) room.description = body.description;
  if (body.images !== undefined) room.images = body.images;

  await room.save();
  res.json(await room.populate('building'));
};

export const deleteRoom = async (req: Request, res: Response) => {
  const roomId = req.params.id;
  if (typeof roomId !== 'string' || !Types.ObjectId.isValid(roomId)) throw new ApiError(404, 'Không tìm thấy phòng');

  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Không tìm thấy phòng');
  const ownerBuilding = await Building.findOne({ _id: room.building, owner: req.user!._id }).select('_id');
  if (!ownerBuilding) throw new ApiError(404, 'Không tìm thấy phòng');
  if (room.status === 'rented') throw new ApiError(400, 'Không thể xóa phòng đang thuê');

  await room.deleteOne();
  res.json({ message: 'Đã xóa phòng' });
};

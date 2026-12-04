import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import Building from '../models/Building.js';
import Contact from '../models/Contact.js';
import Room from '../models/Room.js';
import ApiError from '../utils/ApiError.js';
import { getPaging, pagedResult } from '../utils/pagination.js';

export const createContact = async (req: Request, res: Response) => {
  const { room, name, phone, message } = req.body || {};
  const errors: Record<string, string> = {};
  if (!room) errors.room = 'Vui lòng chọn phòng';
  if (!name?.trim()) errors.name = 'Vui lòng nhập họ tên';
  if (!/^0\d{9}$/.test(phone || '')) errors.phone = 'Số điện thoại phải gồm 10 số, bắt đầu bằng 0';
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);
  if (!Types.ObjectId.isValid(room)) throw new ApiError(404, 'Không tìm thấy phòng trống');
  const db = Room.db.db;
  if (!db) throw new ApiError(500, 'MongoDB chưa kết nối');
  const foundRoom = await db.collection('rooms').findOne({
    _id: new Types.ObjectId(room),
    status: { $in: ['empty', 'available'] },
  });
  if (!foundRoom) throw new ApiError(404, 'Không tìm thấy phòng trống');
  const contact = await Contact.create({ room, name, phone, message: message || '' });
  res.status(201).json(contact);
};

export const getContacts = async (req: Request, res: Response) => {
  const { page, limit, skip } = getPaging(req.query);
  const buildings = await Building.find({ owner: req.user!._id }).select('_id');
  const rooms = await Room.find({ building: { $in: buildings.map((building) => building._id) } }).select('_id');
  const filter: Record<string, unknown> = { room: { $in: rooms.map((room) => room._id) } };
  if (req.query.status === 'new' || req.query.status === 'done') filter.status = req.query.status;
  const [items, total] = await Promise.all([
    Contact.find(filter)
      .populate({ path: 'room', populate: { path: 'building' } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Contact.countDocuments(filter),
  ]);
  res.json(pagedResult(items, total, page, limit));
};

export const updateContact = async (req: Request, res: Response) => {
  const contact = await Contact.findById(req.params.id).populate<{ room: { building: { owner: unknown } } }>({
    path: 'room',
    populate: { path: 'building' },
  });
  if (!contact || String(contact.room.building.owner) !== req.user!._id.toString()) {
    throw new ApiError(404, 'Không tìm thấy liên hệ');
  }
  contact.status = 'done';
  await contact.save();
  res.json(contact);
};

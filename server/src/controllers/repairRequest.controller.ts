import fs from 'node:fs';
import type { Request, Response } from 'express';
import { Types, type RootFilterQuery } from 'mongoose';
import Building from '../models/Building.js';
import Contract from '../models/Contract.js';
import Room from '../models/Room.js';
import RepairRequest, { type IRepairRequest, type RepairStatus } from '../models/RepairRequest.js';
import ApiError from '../utils/ApiError.js';
import { getPaging, pagedResult } from '../utils/pagination.js';

const NEXT_STATUS: Partial<Record<RepairStatus, RepairStatus>> = {
  new: 'processing',
  processing: 'done',
};

const DEFAULT_NOTE: Record<RepairStatus, string> = {
  new: 'Người thuê gửi yêu cầu sửa chữa',
  processing: 'Chủ trọ đã tiếp nhận và đang xử lý',
  done: 'Đã sửa chữa hoàn tất',
};

const populateRepair = [
  {
    path: 'room',
    populate: { path: 'building', select: 'name' },
  },
  { path: 'tenant', select: 'name phone email' },
];

// Xoa cac file vua upload neu kiem tra du lieu trong controller bi loi
const cleanupUploadedFiles = (files?: Express.Multer.File[]) => {
  if (!files || files.length === 0) return;
  for (const file of files) {
    fs.unlink(file.path, () => {});
  }
};

// GET /api/repair-requests?status=&page=&limit=
export const getRepairRequests = async (req: Request, res: Response) => {
  const { page, limit, skip } = getPaging(req.query);
  const filter: RootFilterQuery<IRepairRequest> = {};

  if (req.user!.role === 'tenant') {
    filter.tenant = req.user!._id;
  } else {
    const ownerBuildings = await Building.find({ owner: req.user!._id }).select('_id');
    const ownerBuildingIds = ownerBuildings.map((b) => b._id);
    const roomIds = await Room.find({ building: { $in: ownerBuildingIds } }).distinct('_id');
    filter.room = { $in: roomIds };
  }

  const status = req.query.status;
  if (status === 'new' || status === 'processing' || status === 'done') {
    filter.status = status;
  }

  const [items, total] = await Promise.all([
    RepairRequest.find(filter)
      .populate(populateRepair)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    RepairRequest.countDocuments(filter),
  ]);

  res.json(pagedResult(items, total, page, limit));
};

// POST /api/repair-requests (nguoi thue gui yeu cau kem toi da 3 anh)
export const createRepairRequest = async (req: Request, res: Response) => {
  const files = req.files as Express.Multer.File[] | undefined;
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

  const errors: Record<string, string> = {};
  if (!title) errors.title = 'Vui lòng nhập tiêu đề sự cố';
  if (!description) errors.description = 'Vui lòng nhập mô tả chi tiết';

  if (Object.keys(errors).length > 0) {
    cleanupUploadedFiles(files);
    throw new ApiError(400, 'Dữ liệu yêu cầu sửa chữa không hợp lệ', errors);
  }

  // Phong duoc lay tu hop dong dang hieu luc cua nguoi thue
  const activeContract = await Contract.findOne({ tenant: req.user!._id, status: 'active' });
  if (!activeContract) {
    cleanupUploadedFiles(files);
    throw new ApiError(400, 'Bạn chưa có hợp đồng thuê phòng đang hiệu lực');
  }

  const images = (files || []).map((file) => `/uploads/${file.filename}`);

  const repair = await RepairRequest.create({
    room: activeContract.room,
    tenant: req.user!._id,
    title,
    description,
    images,
    status: 'new',
    history: [
      {
        status: 'new',
        note: DEFAULT_NOTE.new,
        at: new Date(),
      },
    ],
  });

  await repair.populate(populateRepair);
  res.status(201).json(repair);
};

// PATCH /api/repair-requests/:id/status (chu tro cap nhat trang thai theo thu tu tien)
export const updateRepairStatus = async (req: Request, res: Response) => {
  const repairId = req.params.id;
  if (typeof repairId !== 'string' || !Types.ObjectId.isValid(repairId)) {
    throw new ApiError(404, 'Không tìm thấy yêu cầu sửa chữa');
  }

  const repair = await RepairRequest.findById(repairId);
  if (!repair) throw new ApiError(404, 'Không tìm thấy yêu cầu sửa chữa');

  // Kiem tra phong cua yeu cau co thuoc day tro cua chu tro nay khong
  const room = await Room.findById(repair.room).select('building');
  const building = room
    ? await Building.findOne({ _id: room.building, owner: req.user!._id }).select('_id')
    : null;
  if (!building) throw new ApiError(404, 'Không tìm thấy yêu cầu sửa chữa');

  const nextStatus = req.body?.status as RepairStatus | undefined;
  const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

  const allowedNext = NEXT_STATUS[repair.status];
  if (!nextStatus || nextStatus !== allowedNext) {
    throw new ApiError(400, 'Chỉ được chuyển trạng thái tiến: Mới -> Đang xử lý -> Đã xong');
  }

  repair.status = nextStatus;
  repair.history.push({
    status: nextStatus,
    note: note || DEFAULT_NOTE[nextStatus],
    at: new Date(),
  });

  await repair.save();
  await repair.populate(populateRepair);
  res.json(repair);
};

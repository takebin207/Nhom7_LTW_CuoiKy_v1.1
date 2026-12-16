import type { Request, Response } from 'express';
import { Types, type QueryFilter } from 'mongoose';
import Building from '../models/Building.js';
import Contract, { type ContractStatus, type IContract } from '../models/Contract.js';
import Room from '../models/Room.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { escapeRegex, getPaging, pagedResult } from '../utils/pagination.js';

interface CreateContractBody {
  room?: string;
  tenant?: string;
  startDate?: string;
  endDate?: string;
  rentPrice?: number;
  deposit?: number;
  note?: string;
}

const populateContract = [
  {
    path: 'room',
    populate: { path: 'building', select: 'name address elecPrice waterPrice serviceFee' },
  },
  { path: 'tenant', select: 'name email phone isActive' },
];

// Id cac phong thuoc day tro cua chu tro dang dang nhap (co the loc them theo 1 day tro)
const getOwnerRoomIds = async (ownerId: Types.ObjectId, buildingId?: string): Promise<Types.ObjectId[]> => {
  const buildingFilter: Record<string, unknown> = { owner: ownerId };
  if (buildingId) buildingFilter._id = buildingId;
  const buildingIds = await Building.find(buildingFilter).distinct('_id');
  return Room.find({ building: { $in: buildingIds } }).distinct('_id');
};

// Phong co thuoc day tro cua chu tro nay khong
const isOwnerRoom = async (ownerId: Types.ObjectId, buildingId: Types.ObjectId) =>
  Boolean(await Building.exists({ _id: buildingId, owner: ownerId }));

// GET /api/contracts?status=&building=&q=&page=&limit=  (chu tro)
export const getContracts = async (req: Request, res: Response) => {
  const { status, building } = req.query;
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const { page, limit, skip } = getPaging(req.query);

  // Chi lay hop dong o cac phong thuoc day tro cua chu tro nay
  const buildingId = typeof building === 'string' && building.trim() ? building.trim() : undefined;
  if (buildingId && !Types.ObjectId.isValid(buildingId)) {
    throw new ApiError(400, 'Mã dãy trọ không hợp lệ');
  }
  const roomIds = await getOwnerRoomIds(req.user!._id, buildingId);

  const filter: QueryFilter<IContract> = { room: { $in: roomIds } };
  if (status === 'active' || status === 'ended') {
    filter.status = status as ContractStatus;
  }

  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    const tenantIds = await User.find({
      role: 'tenant',
      owner: req.user!._id,
      $or: [{ name: regex }, { email: regex }, { phone: regex }],
    }).distinct('_id');
    filter.tenant = { $in: tenantIds };
  }

  const [items, total] = await Promise.all([
    Contract.find(filter)
      .populate(populateContract)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Contract.countDocuments(filter),
  ]);

  res.json(pagedResult(items, total, page, limit));
};

// GET /api/contracts/me  (nguoi thue xem hop dong dang hieu luc)
export const getMyContract = async (req: Request, res: Response) => {
  const contract = await Contract.findOne({
    tenant: req.user!._id,
    status: 'active',
  }).populate(populateContract);

  res.json(contract);
};

// POST /api/contracts  (chu tro tao hop dong moi)
export const createContract = async (req: Request, res: Response) => {
  const body: CreateContractBody = req.body || {};
  const { room, tenant, startDate, endDate, rentPrice, deposit, note } = body;

  const errors: Record<string, string> = {};
  if (!room) errors.room = 'Vui lòng chọn phòng';
  if (!tenant) errors.tenant = 'Vui lòng chọn người thuê';
  if (!startDate) errors.startDate = 'Vui lòng chọn ngày bắt đầu';
  if (!endDate) errors.endDate = 'Vui lòng chọn ngày kết thúc';

  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;
  if (start && Number.isNaN(start.getTime())) errors.startDate = 'Ngày bắt đầu không hợp lệ';
  if (end && Number.isNaN(end.getTime())) errors.endDate = 'Ngày kết thúc không hợp lệ';
  if (start && end && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end <= start) {
    errors.endDate = 'Ngày kết thúc phải sau ngày bắt đầu';
  }

  if (deposit !== undefined && (Number.isNaN(Number(deposit)) || Number(deposit) < 0)) {
    errors.deposit = 'Tiền cọc không được âm';
  }
  if (rentPrice !== undefined && (Number.isNaN(Number(rentPrice)) || Number(rentPrice) < 0)) {
    errors.rentPrice = 'Tiền thuê không được âm';
  }

  if (Object.keys(errors).length) {
    throw new ApiError(400, 'Dữ liệu hợp đồng không hợp lệ', errors);
  }

  const roomDoc = await Room.findById(room);
  if (!roomDoc || !(await isOwnerRoom(req.user!._id, roomDoc.building))) {
    throw new ApiError(404, 'Không tìm thấy phòng');
  }
  if (roomDoc.status === 'repairing') {
    throw new ApiError(400, 'Phòng đang sửa chữa, không thể tạo hợp đồng', {
      room: 'Phòng đang sửa chữa',
    });
  }

  const existingRoomContract = await Contract.findOne({ room: roomDoc._id, status: 'active' });
  if (existingRoomContract || roomDoc.status === 'rented') {
    throw new ApiError(409, 'Phòng này đang có hợp đồng hiệu lực', {
      room: 'Phòng đã có hợp đồng hiệu lực',
    });
  }

  const tenantDoc = await User.findOne({ _id: tenant, role: 'tenant', owner: req.user!._id });
  if (!tenantDoc) throw new ApiError(404, 'Không tìm thấy người thuê');
  if (!tenantDoc.isActive) {
    throw new ApiError(400, 'Tài khoản người thuê đang bị khóa', {
      tenant: 'Tài khoản người thuê đang bị khóa',
    });
  }
  if (!tenantDoc.isApproved) {
    throw new ApiError(400, 'Tài khoản người thuê chưa được duyệt', {
      tenant: 'Tài khoản người thuê chưa được duyệt',
    });
  }

  const existingTenantContract = await Contract.findOne({ tenant: tenantDoc._id, status: 'active' });
  if (existingTenantContract) {
    throw new ApiError(409, 'Người thuê này đang có hợp đồng hiệu lực ở phòng khác', {
      tenant: 'Người thuê đang có hợp đồng hiệu lực',
    });
  }

  const contract = await Contract.create({
    room: roomDoc._id,
    tenant: tenantDoc._id,
    startDate: start!,
    endDate: end!,
    rentPrice: rentPrice !== undefined ? Number(rentPrice) : roomDoc.price,
    deposit: deposit !== undefined ? Number(deposit) : 0,
    note: note || '',
    status: 'active',
  });

  roomDoc.status = 'rented';
  await roomDoc.save();

  await contract.populate(populateContract);
  res.status(201).json(contract);
};

// PATCH /api/contracts/:id/end  (chu tro ket thuc hop dong)
export const endContract = async (req: Request, res: Response) => {
  const contract = await Contract.findById(req.params.id);
  // Hop dong cua chu tro khac cung bao 404 de khong lo la hop dong do co ton tai
  const roomDoc = contract ? await Room.findById(contract.room).select('building') : null;
  if (!contract || !roomDoc || !(await isOwnerRoom(req.user!._id, roomDoc.building))) {
    throw new ApiError(404, 'Không tìm thấy hợp đồng');
  }

  if (contract.status === 'ended') {
    throw new ApiError(400, 'Hợp đồng này đã kết thúc trước đó');
  }

  contract.status = 'ended';
  contract.endedAt = new Date();
  await contract.save();

  await Room.findByIdAndUpdate(contract.room, { status: 'empty' });

  await contract.populate(populateContract);
  res.json(contract);
};

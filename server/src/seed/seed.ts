import 'dotenv/config';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import User, { type UserDoc } from '../models/User.js';
import Building, { type BuildingDoc } from '../models/Building.js';
import Room, { type RoomDoc } from '../models/Room.js';
import Contact from '../models/Contact.js';
import Contract, { type ContractDoc } from '../models/Contract.js';
import Reading from '../models/Reading.js';
import RepairRequest from '../models/RepairRequest.js';
import Invoice from '../models/Invoice.js';
import { calcInvoice } from '../utils/calcInvoice.js';

// Chay: npm run seed  (xoa du lieu cu va tao lai)
// Moi thanh vien viet them ham seed cho collection cua minh roi goi trong run()

// Tai khoan dang nhap that lay tu .env (khong ghi mat khau vao code vi repo de cong khai)
const requireEnv = (name: string) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Thieu bien ${name} trong server/.env (xem .env.example)`);
  return value;
};

// Nguoi thue mau khac: email @example.com (ten mien danh rieng cho vi du, khong gui mail toi ai)
// va mat khau ngau nhien, khong in ra -> khong ai dang nhap duoc bang cac tai khoan nay
const randomPassword = () => crypto.randomBytes(12).toString('base64url');

const seedUsers = async () => {
  const ownerEmail = requireEnv('SEED_OWNER_EMAIL');
  const ownerPassword = requireEnv('SEED_OWNER_PASSWORD');
  const tenantEmail = requireEnv('SEED_TENANT_EMAIL');
  const tenantPassword = requireEnv('SEED_TENANT_PASSWORD');

  await User.deleteMany({});

  const owner = await User.create({
    name: process.env.SEED_OWNER_NAME?.trim() || 'Chủ trọ',
    email: ownerEmail,
    password: ownerPassword,
    phone: '0901234567',
    role: 'owner',
  });

  const tenantNames = [
    'Trần Thị Lan', 'Lê Văn Hùng', 'Phạm Minh Tuấn', 'Hoàng Thu Trang', 'Vũ Đức Anh',
    'Đỗ Thị Mai', 'Bùi Quang Huy', 'Ngô Thanh Hà', 'Đặng Văn Long', 'Lý Thị Hoa',
  ];

  // dung create tung cai de chay hook hash password
  const tenants: UserDoc[] = [];
  for (const [i, name] of tenantNames.entries()) {
    const tenant = await User.create({
      name,
      email: i === 0 ? tenantEmail : `thue${i + 1}@example.com`,
      password: i === 0 ? tenantPassword : randomPassword(),
      phone: `09120000${String(i).padStart(2, '0')}`,
      idCard: `0012030000${String(i).padStart(2, '0')}`,
      role: 'tenant',
      owner: owner._id,
    });
    tenants.push(tenant);
  }

  // 2 tai khoan tu dang ky dang cho chu tro duyet (de demo chuc nang duyet)
  for (const [i, name] of ['Phan Văn Khoa', 'Mai Thị Ngọc'].entries()) {
    await User.create({
      name,
      email: `dangky${i + 1}@example.com`,
      password: randomPassword(),
      phone: `09130000${String(i).padStart(2, '0')}`,
      role: 'tenant',
      owner: owner._id,
      isApproved: false,
    });
  }

  // 1 chu tro tu dang ky dang cho quan tri vien duyet
  await User.create({
    name: 'Trịnh Văn Nam',
    email: 'chutro.moi@example.com',
    password: randomPassword(),
    phone: '0914000000',
    role: 'owner',
    isApproved: false,
  });

  // Quan tri vien (duyet chu tro moi), chi tao khi co SEED_ADMIN_* trong .env
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (adminEmail && adminPassword) {
    await User.create({ name: 'Quản trị viên', email: adminEmail, password: adminPassword, role: 'admin' });
  }

  console.log(`- users: 1 chu tro (${ownerEmail}), ${tenants.length} nguoi thue (${tenantEmail}), 2 nguoi thue + 1 chu tro cho duyet`);
  console.log(adminEmail && adminPassword ? `- admin: ${adminEmail}` : '- admin: bo qua (chua dat SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)');
  return { owner, tenants };
};

// Tai khoan nhan tien QR cho day dau tien, lay tu .env neu co (khong bat buoc)
const seedBank = () => {
  const bin = process.env.SEED_BANK_BIN?.trim();
  const accountNo = process.env.SEED_BANK_ACCOUNT?.trim();
  const accountName = process.env.SEED_BANK_NAME?.trim();
  return bin && accountNo && accountName ? { bin, accountNo, accountName } : null;
};

const seedTV2 = async (owner: UserDoc) => {
  await Contact.deleteMany({});
  await Room.deleteMany({});
  await Building.deleteMany({});

  const buildings: BuildingDoc[] = await Building.create([
    {
      name: 'Khu Trọ An Bình',
      address: '25 Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ',
      owner: owner._id,
      elecPrice: 3500,
      waterPrice: 100000,
      serviceFee: 50000,
      bank: seedBank(),
      elecTiers: [
        { upTo: 50, price: 1800 },
        { upTo: 100, price: 2300 },
        { upTo: 999999, price: 3000 },
      ],
    },
    {
      name: 'Khu Trọ Xanh',
      address: '88 Lý Tự Trọng, Ninh Kiều, Cần Thơ',
      owner: owner._id,
      elecPrice: 3800,
      waterPrice: 120000,
      serviceFee: 70000,
      elecTiers: [],
    },
  ]);

  const roomTemplates: [string, number, number, number, number][] = [
    ['A101', 1800000, 18, 1, 2], ['A102', 2200000, 24, 1, 3], ['A103', 1600000, 16, 1, 2],
    ['A201', 1950000, 20, 2, 2], ['A202', 2500000, 26, 2, 4], ['A203', 1750000, 17, 2, 2],
    ['A301', 2300000, 23, 3, 3], ['A302', 2100000, 21, 3, 3], ['A303', 1850000, 19, 3, 2],
    ['B101', 2000000, 20, 1, 2], ['B102', 2400000, 25, 1, 3], ['B201', 2150000, 22, 2, 3],
    ['B202', 2600000, 28, 2, 4], ['B301', 1900000, 19, 3, 2], ['B302', 2250000, 24, 3, 3],
  ];
  const rooms: RoomDoc[] = [];
  for (let i = 0; i < roomTemplates.length; i++) {
    const [code, price, area, floor, maxPeople] = roomTemplates[i];
    rooms.push(await Room.create({
      building: i < 9 ? buildings[0]._id : buildings[1]._id,
      code,
      price,
      area,
      floor,
      maxPeople,
      status: i === 2 || i === 5 || i === 8 || i === 10 ? 'repairing' : 'empty',
      description: 'Phòng thoáng mát, gần khu vực an ninh, có internet.',
      images: [],
    }));
  }

  await Contact.create([
    { room: rooms[0]._id, name: 'Nguyễn Gia Huy', phone: '0909123456', message: 'Tôi muốn xem phòng vào chiều nay.', status: 'new' },
    { room: rooms[3]._id, name: 'Trần Bảo Châu', phone: '0987654321', message: 'Phòng có internet không ạ?', status: 'done' },
    { room: rooms[9]._id, name: 'Lê Minh Khang', phone: '0912345678', message: 'Cho tôi xin thông tin hợp đồng.', status: 'new' },
  ]);

  console.log(`- buildings: ${buildings.length}; rooms: ${rooms.length}; contacts: 3`);
  return { buildings, rooms };
};

const seedContracts = async (rooms: RoomDoc[], tenants: UserDoc[]) => {
  await Contract.deleteMany({});

  // Chon 8 phong trang thai 'empty' de tao hop dong active (bo qua phong dang 'repairing')
  const availableRooms = rooms.filter((r) => r.status === 'empty').slice(0, 8);
  const now = new Date();
  const contracts: ContractDoc[] = [];

  for (let i = 0; i < availableRooms.length && i < tenants.length; i++) {
    const room = availableRooms[i];
    const tenant = tenants[i];

    const startDate = new Date(now);
    startDate.setMonth(startDate.getMonth() - ((i % 4) + 1));

    const endDate = new Date(startDate);
    endDate.setFullYear(endDate.getFullYear() + 1);

    const contract = await Contract.create({
      room: room._id,
      tenant: tenant._id,
      startDate,
      endDate,
      rentPrice: room.price,
      deposit: room.price,
      status: 'active',
      note: i === 0 ? 'Thanh toán tiền phòng vào ngày 05 hàng tháng' : '',
    });

    room.status = 'rented';
    await room.save();
    contracts.push(contract);
  }

  // Them 1 hop dong da ket thuc cho phong trong con lai de test lich su
  const endedRoom = rooms.find((r) => r.status === 'empty');
  if (endedRoom && tenants[8]) {
    const oldStart = new Date(now);
    oldStart.setFullYear(oldStart.getFullYear() - 1);
    oldStart.setMonth(oldStart.getMonth() - 2);
    const oldEnd = new Date(now);
    oldEnd.setMonth(oldEnd.getMonth() - 2);

    contracts.push(
      await Contract.create({
        room: endedRoom._id,
        tenant: tenants[8]._id,
        startDate: oldStart,
        endDate: oldEnd,
        rentPrice: endedRoom.price,
        deposit: endedRoom.price,
        status: 'ended',
        endedAt: oldEnd,
        note: 'Đã bàn giao lại phòng đúng hạn',
      })
    );
  }

  console.log(`- contracts: ${contracts.length} (${availableRooms.length} active)`);
  return contracts;
};

// Tao chuoi YYYY-MM lui ve truoc offset thang so voi hien tai
const getMonthOffset = (offset: number) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const seedReadings = async (contracts: ContractDoc[]) => {
  await Reading.deleteMany({});
  await RepairRequest.deleteMany({});

  const activeContracts = contracts.filter((c) => c.status === 'active');
  // Seed 3 thang gan nhat (thang-3, thang-2, thang-1) de thang hien tai tu lay chi so cu
  const months = [getMonthOffset(3), getMonthOffset(2), getMonthOffset(1)];

  let readingCount = 0;
  for (const [idx, contract] of activeContracts.entries()) {
    let elec = 100 + idx * 25;
    let water = 20 + idx * 5;

    for (const month of months) {
      const elecUsed = 65 + (idx % 4) * 15;
      const waterUsed = 4 + (idx % 3);

      await Reading.create({
        room: contract.room,
        month,
        elecOld: elec,
        elecNew: elec + elecUsed,
        waterOld: water,
        waterNew: water + waterUsed,
      });

      elec += elecUsed;
      water += waterUsed;
      readingCount++;
    }
  }

  // Seed them vai yeu cau sua chua mau cho nguoi thue dau tien va thu hai
  const repairs = [];
  if (activeContracts[0]) {
    repairs.push(
      await RepairRequest.create({
        room: activeContracts[0].room,
        tenant: activeContracts[0].tenant,
        title: 'Vòi nước nhà vệ sinh bị rỉ nước',
        description: 'Vòi sen ở phòng tắm bị rỉ nước liên tục từ tối qua, nhờ chủ trọ kiểm tra giúp.',
        images: [],
        status: 'new',
        history: [
          {
            status: 'new',
            note: 'Người thuê gửi yêu cầu sửa chữa',
            at: new Date(Date.now() - 1000 * 60 * 60 * 5),
          },
        ],
      }),
      await RepairRequest.create({
        room: activeContracts[0].room,
        tenant: activeContracts[0].tenant,
        title: 'Đèn ban công bị chập chờn',
        description: 'Bóng đèn ngoài ban công nhấp nháy không sáng ổn định.',
        images: [],
        status: 'done',
        history: [
          {
            status: 'new',
            note: 'Người thuê gửi yêu cầu sửa chữa',
            at: new Date(Date.now() - 1000 * 60 * 60 * 72),
          },
          {
            status: 'processing',
            note: 'Đã mua bóng đèn mới, chiều thợ qua thay',
            at: new Date(Date.now() - 1000 * 60 * 60 * 48),
          },
          {
            status: 'done',
            note: 'Đã thay bóng đèn LED mới hoạt động bình thường',
            at: new Date(Date.now() - 1000 * 60 * 60 * 24),
          },
        ],
      })
    );
  }

  if (activeContracts[1]) {
    repairs.push(
      await RepairRequest.create({
        room: activeContracts[1].room,
        tenant: activeContracts[1].tenant,
        title: 'Ổ cắm điện gần bàn học bị lỏng',
        description: 'Ổ cắm 2 chấu bị lỏng, cắm sạc hay bị mất điện.',
        images: [],
        status: 'processing',
        history: [
          {
            status: 'new',
            note: 'Người thuê gửi yêu cầu sửa chữa',
            at: new Date(Date.now() - 1000 * 60 * 60 * 20),
          },
          {
            status: 'processing',
            note: 'Thợ điện hẹn sáng mai qua siết lại ổ cắm',
            at: new Date(Date.now() - 1000 * 60 * 60 * 6),
          },
        ],
      })
    );
  }

  console.log(`- readings: ${readingCount}; repairrequests: ${repairs.length}`);
};

const seedInvoices = async (contracts: ContractDoc[]) => {
  await Invoice.deleteMany({});
  const activeContracts = contracts.filter((c) => c.status === 'active');
  if (activeContracts.length === 0) return;

  const months = [getMonthOffset(3), getMonthOffset(2), getMonthOffset(1)];
  const latestMonth = months[months.length - 1];

  const roomIds = activeContracts.map((c) => c.room);
  const [rooms, readings] = await Promise.all([
    Room.find({ _id: { $in: roomIds } }).populate<{ building: BuildingDoc }>('building'),
    Reading.find({ room: { $in: roomIds }, month: { $in: months } }),
  ]);

  const roomMap = new Map(rooms.map((r) => [r._id.toString(), r]));
  const readingMap = new Map(readings.map((rd) => [`${rd.room.toString()}_${rd.month}`, rd]));

  let createdCount = 0;
  let unpaidCount = 0;

  for (const [idx, contract] of activeContracts.entries()) {
    const room = roomMap.get(contract.room.toString());
    const building = room?.building;
    if (!room || !building) continue;

    for (const month of months) {
      const reading = readingMap.get(`${contract.room.toString()}_${month}`);
      if (!reading) continue;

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

      const isUnpaid = month === latestMonth && idx < 3;
      const [y, m] = month.split('-').map(Number);

      await Invoice.create({
        room: contract.room,
        contract: contract._id,
        tenant: contract.tenant,
        month,
        ...calculated,
        status: isUnpaid ? 'unpaid' : 'paid',
        paidAt: isUnpaid ? undefined : new Date(y, m - 1, 10),
      });

      createdCount++;
      if (isUnpaid) unpaidCount++;
    }
  }

  console.log(`- invoices: ${createdCount} (${unpaidCount} chua thu)`);
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI as string);

  // Seed xoa sach du lieu cu. Database dang co nguoi dung thi bat buoc them --force,
  // tranh chay nham len database that (vd quen doi ten database trong .env)
  const dbName = mongoose.connection.db?.databaseName;
  const userCount = await User.countDocuments();
  if (userCount > 0 && !process.argv.includes('--force')) {
    console.error(
      `Database "${dbName}" dang co ${userCount} tai khoan. Seed se XOA TOAN BO du lieu.\n` +
        'Nen sao luu truoc: npm run backup\n' +
        'Neu chac chan muon xoa va tao lai: npm run seed -- --force'
    );
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log(`Dang seed du lieu vao database "${dbName}"...`);

  const { owner, tenants } = await seedUsers();
  const { rooms } = await seedTV2(owner);
  const contracts = await seedContracts(rooms, tenants);
  await seedReadings(contracts);
  await seedInvoices(contracts);

  await mongoose.disconnect();
  console.log('Xong!');
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

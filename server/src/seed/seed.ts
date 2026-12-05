import 'dotenv/config';
import mongoose from 'mongoose';
import User, { type UserDoc } from '../models/User.js';
import Building, { type BuildingDoc } from '../models/Building.js';
import Room, { type RoomDoc } from '../models/Room.js';
import Contact from '../models/Contact.js';
import Contract, { type ContractDoc } from '../models/Contract.js';

// Chay: npm run seed  (xoa du lieu cu va tao lai)
// Moi thanh vien viet them ham seed cho collection cua minh roi goi trong run()

const seedUsers = async () => {
  await User.deleteMany({});

  const owner = await User.create({
    name: 'Nguyễn Văn Chủ',
    email: 'chutro@demo.com',
    password: '123456',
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
      email: i === 0 ? 'nguoithue@demo.com' : `thue${i + 1}@demo.com`,
      password: '123456',
      phone: `09120000${String(i).padStart(2, '0')}`,
      idCard: `0012030000${String(i).padStart(2, '0')}`,
      role: 'tenant',
    });
    tenants.push(tenant);
  }

  console.log(`- users: 1 chu tro, ${tenants.length} nguoi thue`);
  return { owner, tenants };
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

  const roomTemplates = [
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

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI as string);
  console.log('Dang seed du lieu...');

  const { owner, tenants } = await seedUsers();
  const { rooms } = await seedTV2(owner);
  await seedContracts(rooms, tenants);
  // await seedReadings(contracts);                                 // TV4
  // await seedInvoices(contracts);                                 // TV5

  await mongoose.disconnect();
  console.log('Xong!');
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

import 'dotenv/config';
import mongoose from 'mongoose';
import User, { type UserDoc } from '../models/User.js';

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

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI as string);
  console.log('Dang seed du lieu...');

  const { owner, tenants } = await seedUsers();
  // const { buildings, rooms } = await seedRooms(owner);          // TV2
  // const contracts = await seedContracts(rooms, tenants);         // TV3
  // await seedReadings(contracts);                                 // TV4
  // await seedInvoices(contracts);                                 // TV5

  await mongoose.disconnect();
  console.log('Xong!');
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

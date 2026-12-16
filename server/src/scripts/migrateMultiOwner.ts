import 'dotenv/config';
import mongoose, { type Types } from 'mongoose';
import User from '../models/User.js';
import Contract from '../models/Contract.js';
import Room from '../models/Room.js';
import Building from '../models/Building.js';

// Chay: npm run migrate:multi-owner            -> chi in ra se doi gi
//       npm run migrate:multi-owner -- --force -> ghi vao database
// Chuyen du lieu cu (1 chu tro) sang nhieu chu tro, KHONG xoa gi:
// 1. Gan chu tro cho nguoi thue chua co: theo hop dong gan nhat -> phong -> day tro -> chu tro;
//    chua co hop dong ma database chi co 1 chu tro thi gan cho chu tro do.
// 2. Tao tai khoan quan tri vien tu SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD neu chua co.

const ownerFromContracts = async (tenantId: Types.ObjectId) => {
  const contract = await Contract.findOne({ tenant: tenantId }).sort({ startDate: -1 }).select('room');
  if (!contract) return null;
  const room = await Room.findById(contract.room).select('building');
  if (!room) return null;
  const building = await Building.findById(room.building).select('owner');
  return building?.owner ?? null;
};

const run = async () => {
  const apply = process.argv.includes('--force');
  await mongoose.connect(process.env.MONGO_URI as string);
  console.log(`Database "${mongoose.connection.db!.databaseName}"${apply ? '' : ' (chay thu, chua ghi gi)'}`);

  const owners = await User.find({ role: 'owner' }).select('_id email');
  const soleOwner = owners.length === 1 ? owners[0] : null;

  const tenants = await User.find({ role: 'tenant', owner: { $exists: false } }).select('_id email');
  let assigned = 0;
  const unresolved: string[] = [];
  for (const t of tenants) {
    const ownerId = (await ownerFromContracts(t._id)) ?? soleOwner?._id ?? null;
    if (!ownerId) {
      unresolved.push(t.email);
      continue;
    }
    if (apply) await User.updateOne({ _id: t._id }, { $set: { owner: ownerId } });
    assigned++;
  }
  console.log(`- nguoi thue chua co chu tro: ${tenants.length}, gan duoc: ${assigned}`);
  if (unresolved.length) console.log(`  khong xac dinh duoc (gan tay sau): ${unresolved.join(', ')}`);

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword) {
    console.log('- admin: bo qua (chua dat SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)');
  } else {
    const existed = await User.findOne({ email: adminEmail }).select('role');
    if (existed?.role === 'admin') console.log(`- admin: ${adminEmail} da co`);
    else if (existed) console.log(`- admin: email ${adminEmail} dang la tai khoan ${existed.role}, hay doi email khac`);
    else {
      if (apply) await User.create({ name: 'Quản trị viên', email: adminEmail, password: adminPassword, role: 'admin' });
      console.log(`- admin: tao ${adminEmail}`);
    }
  }

  if (!apply) console.log('Them --force de ghi vao database.');
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});

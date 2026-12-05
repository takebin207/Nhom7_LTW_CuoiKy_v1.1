import dotenv from 'dotenv';
import mongoose, { Types } from 'mongoose';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Building from '../models/Building.js';
import Room from '../models/Room.js';
import User from '../models/User.js';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(scriptDirectory, '../../.env') });

const applyChanges = process.argv.includes('--apply');
const log = (message) => console.log(`[${new Date().toISOString()}] ${message}`);
const fail = (message) => {
  throw new Error(message);
};

const asObjectId = (value, label) => {
  if (value instanceof Types.ObjectId) return value;
  if (typeof value === 'string' && /^[\da-f]{24}$/i.test(value)) return new Types.ObjectId(value);
  fail(`${label} không phải ObjectId hợp lệ`);
};

const textValue = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) fail(`${label} bị thiếu hoặc không hợp lệ`);
  return value.trim();
};

const nonNegativeNumber = (value, fallback, label) => {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    fail(`${label} phải là số không âm`);
  }
  return value;
};

const hasValue = (value) => value !== undefined && value !== null && value !== '';

const sameKeyPattern = (left, right) => {
  const leftEntries = Object.entries(left || {});
  const rightEntries = Object.entries(right || {});
  return leftEntries.length === rightEntries.length
    && leftEntries.every(([key, value], index) => {
      const [rightKey, rightValue] = rightEntries[index] || [];
      return key === rightKey && value === rightValue;
    });
};

const indexSummary = (indexes) => indexes.map((index) => ({
  name: index.name,
  key: index.key,
  unique: Boolean(index.unique),
}));

const run = async () => {
  if (!process.env.MONGO_URI) fail('Thiếu MONGO_URI; hãy cấu hình server/.env');
  if (process.argv.includes('--apply') && process.argv.includes('--dry-run')) {
    fail('Chỉ chọn một trong --apply hoặc --dry-run');
  }
  const unknownArguments = process.argv.slice(2).filter((arg) => !['--apply', '--dry-run'].includes(arg));
  if (unknownArguments.length) fail(`Tham số không được hỗ trợ: ${unknownArguments.join(', ')}`);

  mongoose.set('autoIndex', false);
  log(`Bắt đầu migration ở chế độ ${applyChanges ? 'APPLY' : 'DRY-RUN'}; autoIndex đã tắt.`);
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  if (!db) fail('Không lấy được kết nối database');
  log(`Đã kết nối MongoDB database "${mongoose.connection.name}".`);

  log("Bước 1/6: Tìm owner mặc định có role 'landlord' hoặc 'owner'.");
  const defaultOwner = await User.findOne({ role: { $in: ['landlord', 'owner'] } })
    .sort({ createdAt: 1, _id: 1 })
    .select('_id')
    .lean()
    .exec();
  if (!defaultOwner) {
    fail("Không tìm thấy user role 'landlord' hoặc 'owner'; dừng trước khi ghi dữ liệu.");
  }
  const defaultOwnerId = asObjectId(defaultOwner._id, 'owner._id');
  log(`Owner mặc định: ${defaultOwnerId.toString()}.`);

  const buildingsCollection = db.collection(Building.collection.name);
  const roomsCollection = db.collection(Room.collection.name);
  const propertiesExists = await db.listCollections({ name: 'properties' }, { nameOnly: true }).hasNext();
  const propertiesCollection = propertiesExists ? db.collection('properties') : null;
  const properties = propertiesCollection ? await propertiesCollection.find({}).toArray() : [];
  log(`Bước 2/6: Đọc properties cũ: ${propertiesExists ? properties.length : 'collection không tồn tại'}.`);

  const defaultElecPrice = Building.schema.path('elecPrice')?.defaultValue;
  const defaultWaterPrice = Building.schema.path('waterPrice')?.defaultValue;
  const defaultServiceFee = Building.schema.path('serviceFee')?.defaultValue;
  const propertyBuildingDocs = [];

  for (const property of properties) {
    const id = asObjectId(property._id, 'properties._id');
    const ownerId = hasValue(property.owner) ? asObjectId(property.owner, `property ${id} owner`) : defaultOwnerId;
    const tiers = property.elecTiers;
    if (hasValue(tiers) && !Array.isArray(tiers)) {
      fail(`property ${id}: elecTiers không phải mảng`);
    }

    const document = new Building({
      _id: id,
      name: textValue(property.title || property.name, `property ${id} name`),
      address: textValue(property.address, `property ${id} address`),
      owner: ownerId,
      elecPrice: nonNegativeNumber(
        property.elecPrice ?? property.electricityPrice,
        defaultElecPrice,
        `property ${id} elecPrice`
      ),
      waterPrice: nonNegativeNumber(property.waterPrice, defaultWaterPrice, `property ${id} waterPrice`),
      serviceFee: nonNegativeNumber(property.serviceFee, defaultServiceFee, `property ${id} serviceFee`),
      elecTiers: tiers || [],
      createdAt: property.createdAt instanceof Date ? property.createdAt : new Date(),
      updatedAt: property.updatedAt instanceof Date ? property.updatedAt : new Date(),
    });
    await document.validate();
    propertyBuildingDocs.push(document.toObject({ depopulate: true, versionKey: false, minimize: false }));
    log(`  Property ${id} hợp lệ -> building "${document.name}" (owner ${ownerId}).`);
  }

  const propertyIds = propertyBuildingDocs.map((building) => building._id);
  const existingPropertyBuildings = propertyIds.length
    ? await buildingsCollection.find({ _id: { $in: propertyIds } }).toArray()
    : [];
  const existingBuildingById = new Map(existingPropertyBuildings.map((building) => [building._id.toString(), building]));
  const buildingSetActions = [];

  for (const mappedBuilding of propertyBuildingDocs) {
    const existing = existingBuildingById.get(mappedBuilding._id.toString());
    if (!existing) {
      buildingSetActions.push({ type: 'insert', document: mappedBuilding });
      continue;
    }
    const set = {};
    for (const field of ['name', 'address', 'owner', 'elecPrice', 'waterPrice', 'serviceFee', 'elecTiers', 'createdAt', 'updatedAt']) {
      if (!hasValue(existing[field])) set[field] = mappedBuilding[field];
    }
    buildingSetActions.push({ type: Object.keys(set).length ? 'fill' : 'keep', id: mappedBuilding._id, set });
  }

  const ownerlessBuildings = await buildingsCollection.find({
    $or: [{ owner: { $exists: false } }, { owner: null }],
  }).toArray();
  const allExistingBuildingIds = await buildingsCollection.find({}, { projection: { _id: 1 } }).toArray();
  const knownBuildingIds = new Set([
    ...allExistingBuildingIds.map((building) => building._id.toString()),
    ...propertyBuildingDocs.map((building) => building._id.toString()),
  ]);
  log(`  Kế hoạch dãy: ${buildingSetActions.filter((action) => action.type === 'insert').length} thêm mới, ${buildingSetActions.filter((action) => action.type === 'fill').length} bổ sung trường thiếu, ${buildingSetActions.filter((action) => action.type === 'keep').length} giữ nguyên.`);
  log(`  Dãy hiện có thiếu owner: ${ownerlessBuildings.length}.`);

  log('Bước 3/6: Kiểm tra và lập kế hoạch chuyển đổi rooms.');
  const roomDocuments = await roomsCollection.find({}).toArray();
  const roomActions = [];
  const roomKeyOwners = new Map();
  const statusCounts = { available: 0, occupied: 0 };

  for (const room of roomDocuments) {
    const roomId = asObjectId(room._id, 'rooms._id');
    const propertyId = hasValue(room.property) ? asObjectId(room.property, `room ${roomId} property`) : null;
    const currentBuildingId = hasValue(room.building) ? asObjectId(room.building, `room ${roomId} building`) : null;
    if (propertyId && currentBuildingId && !propertyId.equals(currentBuildingId)) {
      fail(`room ${roomId}: property và building khác nhau; cần xử lý thủ công trước migration`);
    }

    const buildingId = currentBuildingId || propertyId;
    if (!buildingId) fail(`room ${roomId}: thiếu cả property lẫn building`);
    if (!knownBuildingIds.has(buildingId.toString())) {
      fail(`room ${roomId}: không tìm thấy property/building đích ${buildingId}`);
    }

    const code = textValue(room.code || room.roomNumber, `room ${roomId} code`);
    const key = `${buildingId.toString()}:${code}`;
    if (roomKeyOwners.has(key)) {
      fail(`Trùng unique key (building, code): ${key}, rooms ${roomKeyOwners.get(key)} và ${roomId}`);
    }
    roomKeyOwners.set(key, roomId.toString());

    const set = {};
    const unset = {};
    if (!currentBuildingId || typeof room.building === 'string') set.building = buildingId;
    if (propertyId) unset.property = '';
    if (room.code !== code) set.code = code;
    if (room.maxPeople === undefined || room.maxPeople === null) {
      set.maxPeople = nonNegativeNumber(room.maxOccupants, Room.schema.path('maxPeople')?.defaultValue, `room ${roomId} maxPeople`);
      if (set.maxPeople < 1) fail(`room ${roomId}: maxPeople phải lớn hơn 0`);
    }
    if (room.status === 'available') {
      set.status = 'empty';
      statusCounts.available++;
    } else if (room.status === 'occupied') {
      set.status = 'rented';
      statusCounts.occupied++;
    } else if (room.status === undefined || room.status === null) {
      set.status = Room.schema.path('status')?.defaultValue;
    } else if (!['empty', 'rented', 'repairing'].includes(room.status)) {
      fail(`room ${roomId}: status "${room.status}" không nằm trong enum của Room model`);
    }
    roomActions.push({ id: roomId, set, unset });
    log(`  Room ${roomId}: building=${buildingId}, code=${code}, status=${set.status || room.status || 'empty'}, ${Object.keys(set).length || Object.keys(unset).length ? 'cần cập nhật' : 'đã đúng schema'}.`);
  }

  const propertyIndexes = Room.schema.indexes();
  const desiredIndex = propertyIndexes.find(([key, options]) =>
    sameKeyPattern(key, { building: 1, code: 1 }) && options.unique === true
  );
  if (!desiredIndex) fail('Room model không khai báo unique index (building, code) như yêu cầu');
  const [desiredIndexKey, desiredIndexOptions] = desiredIndex;

  const roomIndexes = await roomsCollection.listIndexes().toArray();
  const oldIndexes = roomIndexes.filter((index) => sameKeyPattern(index.key, { property: 1, code: 1 }));
  const desiredIndexes = roomIndexes.filter((index) => sameKeyPattern(index.key, desiredIndexKey));
  const usableDesiredIndex = desiredIndexes.find((index) => index.unique === true);
  const invalidDesiredIndexes = desiredIndexes.filter((index) => index.unique !== true);
  log('Bước 4/6: Kiểm tra index hiện tại và index khai báo trong Room model.');
  log(`  Index cũ (property, code): ${oldIndexes.length}; index mới đúng (building, code, unique): ${usableDesiredIndex ? 'đã có' : 'chưa có'}.`);

  const buildingActions = buildingSetActions.filter((action) => action.type !== 'keep');
  const ownerlessBuildingIds = ownerlessBuildings.map((building) => building._id);
  const roomsNeedingUpdate = roomActions.filter((action) => Object.keys(action.set).length || Object.keys(action.unset).length);
  const report = {
    mode: applyChanges ? 'APPLY' : 'DRY-RUN',
    propertiesRead: properties.length,
    buildingsToInsert: buildingSetActions.filter((action) => action.type === 'insert').length,
    existingBuildingsToFill: buildingSetActions.filter((action) => action.type === 'fill').length,
    existingOwnerlessBuildings: ownerlessBuildingIds.length,
    roomsRead: roomDocuments.length,
    roomsToUpdate: roomsNeedingUpdate.length,
    statusesAvailableToEmpty: statusCounts.available,
    statusesOccupiedToRented: statusCounts.occupied,
    oldPropertyCodeIndexesToDrop: oldIndexes.length,
    invalidBuildingCodeIndexesToDrop: invalidDesiredIndexes.length,
    newUniqueIndexAlreadyPresent: Boolean(usableDesiredIndex),
  };
  log(`Bước 5/6: ${applyChanges ? 'Áp dụng' : 'DRY-RUN, chưa ghi dữ liệu'} kế hoạch: ${JSON.stringify(report)}.`);

  if (applyChanges) {
    for (const action of buildingSetActions) {
      if (action.type === 'insert') {
        await buildingsCollection.insertOne(action.document);
        log(`  Đã tạo building ${action.document._id}.`);
      } else if (action.type === 'fill') {
        await buildingsCollection.updateOne(
          { _id: action.id },
          { $set: action.set }
        );
        log(`  Đã bổ sung các trường còn thiếu cho building ${action.id}: ${Object.keys(action.set).join(', ')}.`);
      }
    }

    for (const building of ownerlessBuildings) {
      await buildingsCollection.updateOne(
        { _id: building._id, $or: [{ owner: { $exists: false } }, { owner: null }] },
        { $set: { owner: defaultOwnerId } }
      );
      log(`  Đã gán owner mặc định cho building ${building._id} nếu vẫn còn thiếu.`);
    }

    for (const index of oldIndexes) {
      await roomsCollection.dropIndex(index.name);
      log(`  Đã xóa index cũ ${index.name}.`);
    }

    for (const action of roomsNeedingUpdate) {
      const update = {};
      if (Object.keys(action.set).length) update.$set = action.set;
      if (Object.keys(action.unset).length) update.$unset = action.unset;
      await roomsCollection.updateOne({ _id: action.id }, update);
      log(`  Đã cập nhật room ${action.id}: set=[${Object.keys(action.set).join(', ')}], unset=[${Object.keys(action.unset).join(', ')}].`);
    }

    for (const index of invalidDesiredIndexes) {
      await roomsCollection.dropIndex(index.name);
      log(`  Đã xóa index building/code không unique ${index.name}.`);
    }
    if (!usableDesiredIndex) {
      await roomsCollection.createIndex(desiredIndexKey, desiredIndexOptions);
      log(`  Đã tạo unique index mới: ${JSON.stringify(desiredIndexKey)}.`);
    } else {
      log(`  Giữ nguyên unique index ${usableDesiredIndex.name}.`);
    }
  } else {
    log('  DRY-RUN: không có thao tác insert/update/dropIndex/createIndex nào được thực hiện.');
  }

  log('Bước 6/6: Báo cáo sau migration.');
  const [buildingTotal, roomTotal, finalIndexes] = await Promise.all([
    buildingsCollection.countDocuments(),
    roomsCollection.countDocuments(),
    roomsCollection.listIndexes().toArray(),
  ]);
  log(JSON.stringify({
    mode: applyChanges ? 'APPLY' : 'DRY-RUN',
    propertiesRead: properties.length,
    buildingsInserted: applyChanges ? buildingSetActions.filter((action) => action.type === 'insert').length : 0,
    buildingsImportedFromProperties: properties.length,
    buildingsAlreadyPresent: applyChanges ? buildingSetActions.filter((action) => action.type !== 'insert').length : 0,
    ownerlessBuildingsFound: ownerlessBuildingIds.length,
    roomsMigrated: applyChanges ? roomsNeedingUpdate.length : 0,
    roomsNeedingMigration: roomsNeedingUpdate.length,
    roomsTotal: roomTotal,
    buildingsTotal: buildingTotal,
    currentRoomIndexes: indexSummary(finalIndexes),
    expectedRoomIndex: { key: desiredIndexKey, unique: true },
  }, null, 2));
};

run()
  .catch((error) => {
    log(`MIGRATION DỪNG LỖI: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    log('Đã đóng kết nối MongoDB.');
  });

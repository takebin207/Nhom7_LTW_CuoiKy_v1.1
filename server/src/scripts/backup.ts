import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

// Chay: npm run backup
// Xuat toan bo collection ra backups/<database>-<thoi gian>/<collection>.json
// Dung Extended JSON de giu dung kieu ObjectId, Date khi khoi phuc lai
const { EJSON } = mongoose.mongo.BSON;

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI as string);
  const db = mongoose.connection.db!;

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dir = path.resolve('backups', `${db.databaseName}-${stamp}`);
  fs.mkdirSync(dir, { recursive: true });

  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  for (const { name } of collections) {
    if (name.startsWith('system.')) continue;
    const docs = await db.collection(name).find().toArray();
    fs.writeFileSync(path.join(dir, `${name}.json`), EJSON.stringify(docs, undefined, 0, { relaxed: false }));
    console.log(`- ${name}: ${docs.length}`);
  }

  await mongoose.disconnect();
  console.log(`Da sao luu vao ${dir}`);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

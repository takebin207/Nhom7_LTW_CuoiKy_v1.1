import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

// Chay: npm run restore -- backups/<thu muc> --force
// Ghi de tung collection bang du lieu trong ban sao luu (collection khong co trong ban sao luu giu nguyen)
const { EJSON } = mongoose.mongo.BSON;

const run = async () => {
  const dirArg = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
  if (!dirArg || !fs.existsSync(dirArg)) {
    throw new Error('Thieu thu muc sao luu. Vd: npm run restore -- backups/nhatro-2026-12-16T10-00-00 --force');
  }
  const dir = path.resolve(dirArg);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));

  await mongoose.connect(process.env.MONGO_URI as string);
  const db = mongoose.connection.db!;

  if (!process.argv.includes('--force')) {
    console.error(
      `Se GHI DE ${files.length} collection cua database "${db.databaseName}" bang du lieu trong ${dir}.\n` +
        'Them --force neu chac chan.'
    );
    await mongoose.disconnect();
    process.exit(1);
  }

  for (const file of files) {
    const name = path.basename(file, '.json');
    const docs = EJSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'), { relaxed: false }) as Record<string, unknown>[];
    await db.collection(name).deleteMany({});
    if (docs.length > 0) await db.collection(name).insertMany(docs);
    console.log(`- ${name}: ${docs.length}`);
  }

  await mongoose.disconnect();
  console.log('Da khoi phuc xong');
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

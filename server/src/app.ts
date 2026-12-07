import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import path from 'path';

import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';

const app = express();

// Render/Railway dat server sau proxy, can dong nay de rate limit lay dung IP that
app.set('trust proxy', 1);

// them cac header bao mat; cho phep client o domain khac (Vercel) load anh trong /uploads
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// CLIENT_URL co the ghi nhieu dia chi, cach nhau dau phay
// vd: https://nhatro.takebin.xyz,https://nhom7-ltw-cuoi-ky-v1-1.vercel.app
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

// anh upload (yeu cau sua chua, anh phong)
app.use('/uploads', express.static(path.resolve('uploads')));

app.get('/', (req, res) => {
  res.json({ message: 'API quan ly nha tro' });
});

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

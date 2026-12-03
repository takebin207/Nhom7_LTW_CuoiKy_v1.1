import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';

import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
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

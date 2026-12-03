import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI as string);
    console.log('Da ket noi MongoDB');
  } catch (err) {
    console.error('Khong ket noi duoc MongoDB:', (err as Error).message);
    process.exit(1);
  }
};

export default connectDB;

import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Da ket noi MongoDB');
  } catch (err) {
    console.error('Khong ket noi duoc MongoDB:', err.message);
    process.exit(1);
  }
};

export default connectDB;

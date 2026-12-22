import mongoose from 'mongoose';

/**
 * Connect to MongoDB using Mongoose
 * Reads MONGODB_URI from environment variables.
 * Never prints raw credentials or full connection strings to console logs.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || !uri.trim()) {
    throw new Error(
      'MONGODB_URI is not defined in environment variables. Please configure a valid MongoDB connection URI in server/.env (e.g., MONGODB_URI=mongodb://localhost:27017/smart_hospital).'
    );
  }

  try {
    const conn = await mongoose.connect(uri);

    console.log(`✅ MongoDB Connected: Database [${conn.connection.name}] on host [${conn.connection.host}]`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    throw error;
  }
};

export default connectDB;

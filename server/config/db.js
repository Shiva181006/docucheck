const mongoose = require('mongoose');

/**
 * Establishes a connection to MongoDB using Mongoose.
 * Fails fast on startup if the database cannot be reached.
 */
async function connectDB(mongoUri) {
  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
}

module.exports = connectDB;

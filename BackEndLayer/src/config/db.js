const mongoose = require("mongoose");
const dns = require("node:dns");

// Ensure DNS lookup for MongoDB Atlas SRV records succeeds on Windows
try {
  dns.setDefaultResultOrder("ipv4first");
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {
  // Ignore DNS config fallback
}

let cachedPromise = null;

/**
 * Connects to MongoDB Atlas using Mongoose.
 * Reuses the active/in-flight connection for Vercel serverless cold starts.
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  try {
    const mongoURI = process.env.MONGO_URI;
    if (!mongoURI) {
      throw new Error("MONGO_URI is not defined in environment variables!");
    }

    if (!cachedPromise) {
      cachedPromise = mongoose.connect(mongoURI, {
        serverSelectionTimeoutMS: 15000,
      });
    }

    const conn = await cachedPromise;
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    cachedPromise = null;
    console.error(`❌ Error connecting to MongoDB: ${error.message}`);
    if (process.env.VERCEL) {
      throw error;
    }
    process.exit(1);
  }
};

module.exports = connectDB;

const dotenv = require("dotenv");
dotenv.config();

const connectDB = require("../src/config/db");
const app = require("../src/app");

module.exports = async (req, res) => {
  try {
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error("Serverless DB init error:", err.message);
    return res.status(503).json({
      success: false,
      message: "Database connection unavailable",
    });
  }
};

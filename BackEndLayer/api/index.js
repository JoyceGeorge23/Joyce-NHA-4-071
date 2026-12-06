const dotenv = require("dotenv");
dotenv.config();

const connectDB = require("../src/config/db");
const app = require("../src/app");

module.exports = async (req, res) => {
  const origin = req.headers.origin;
  if (origin && app.isAllowedOrigin && app.isAllowedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
  }

  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,X-Requested-With");
    return res.status(200).end();
  }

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

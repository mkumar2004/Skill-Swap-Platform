const connectDb = require("../src/Config/db");
const { ConnectCloudinary } = require("../src/Config/cloudinary");
const app = require("../src/app");

let cloudinaryInitialized = false;

module.exports = async (req, res) => {
  if (req.url === "/favicon.ico") {
    return res.status(204).end();
  }

  if (req.url === "/" || req.url === "/api/v1/health") {
    return app(req, res);
  }

  try {
    await connectDb();
    if (!cloudinaryInitialized) {
      ConnectCloudinary();
      cloudinaryInitialized = true;
    }
    return app(req, res);
  } catch (err) {
    console.error("[Serverless] Initialization error:", err.message);
    return res.status(500).json({
      success: false,
      message: err.message || "Server initialization failed.",
    });
  }
};

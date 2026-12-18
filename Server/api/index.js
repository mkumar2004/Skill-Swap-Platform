const connectDb = require("../src/Config/db");
const { ConnectCloudinary } = require("../src/Config/cloudinary");
const app = require("../src/app");

let cloudinaryInitialized = false;

module.exports = async (req, res) => {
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
      message: "Server initialization failed.",
    });
  }
};


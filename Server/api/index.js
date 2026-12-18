const connectDb = require("../src/Config/db");
const { ConnectCloudinary } = require("../src/Config/cloudinary");
const app = require("../src/app");

let cloudinaryInitialized = false;

module.exports = async (req, res) => {
  await connectDb();
  if (!cloudinaryInitialized) {
    ConnectCloudinary();
    cloudinaryInitialized = true;
  }
  return app(req, res);
};


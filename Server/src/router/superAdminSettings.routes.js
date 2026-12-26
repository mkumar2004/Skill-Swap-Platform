const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  handleGetAll,
  handleGetByCategory,
  handleUpdateAll,
  handleUpdateByCategory,
} = require("../controller/superAdminSettings.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/settings", handleGetAll);
router.patch("/settings", handleUpdateAll);
router.get("/settings/:category", handleGetByCategory);
router.patch("/settings/:category", handleUpdateByCategory);

module.exports = router;


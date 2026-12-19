const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const { getOverview } = require("../controller/superAdminOverview.controller");

router.get("/overview", authenticate, requirePlatformAdmin, getOverview);

module.exports = router;


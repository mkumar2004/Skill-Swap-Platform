const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  getHealth,
  getDatabase,
  getServer,
  getPerformance,
  getErrors,
  getServices,
  getTrends,
} = require("../controller/superAdminSystem.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/system/health", getHealth);
router.get("/system/database", getDatabase);
router.get("/system/server", getServer);
router.get("/system/api-performance", getPerformance);
router.get("/system/errors", getErrors);
router.get("/system/services", getServices);
router.get("/system/trends", getTrends);

module.exports = router;

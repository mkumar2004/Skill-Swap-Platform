const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  handleHealth,
  handleDatabase,
  handleServer,
  handleApiPerformance,
  handleErrors,
  handleServices,
  handleTrends,
} = require("../controller/superAdminSystem.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/system/health", handleHealth);
router.get("/system/database", handleDatabase);
router.get("/system/server", handleServer);
router.get("/system/api-performance", handleApiPerformance);
router.get("/system/errors", handleErrors);
router.get("/system/services", handleServices);
router.get("/system/trends", handleTrends);

module.exports = router;


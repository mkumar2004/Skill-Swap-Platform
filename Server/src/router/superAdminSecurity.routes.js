const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  handleOverview,
  handleListEvents,
  handleEventDetails,
  handleListAuditLogs,
  handleAuditLogDetails,
  handleTrends,
} = require("../controller/superAdminSecurity.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/security/overview", handleOverview);
router.get("/security/events", handleListEvents);
router.get("/security/events/:eventId", handleEventDetails);
router.get("/security/trends", handleTrends);
router.get("/audit-logs", handleListAuditLogs);
router.get("/audit-logs/:logId", handleAuditLogDetails);

module.exports = router;


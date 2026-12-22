const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  getOverview,
  getEmails,
  getConversations,
  getMeetings,
  getNotifications,
  getEnquiries,
  getTrends,
  getOrganizationStats,
} = require("../controller/superAdminCommunications.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/communications/overview", getOverview);
router.get("/communications/emails/analytics", getEmails);
router.get("/communications/conversations/analytics", getConversations);
router.get("/communications/meetings/analytics", getMeetings);
router.get("/communications/notifications/analytics", getNotifications);
router.get("/communications/enquiries/analytics", getEnquiries);
router.get("/communications/trends", getTrends);
router.get("/communications/organizations/:organizationId", getOrganizationStats);

module.exports = router;

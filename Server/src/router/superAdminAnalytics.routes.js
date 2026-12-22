const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  getOverview,
  getUserGrowth,
  getOrganizationGrowth,
  getCrmAdoption,
  getAiUsage,
  getOrganizationAdoption,
  getEngagement,
} = require("../controller/superAdminAnalytics.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/analytics/overview", getOverview);
router.get("/analytics/user-growth", getUserGrowth);
router.get("/analytics/organization-growth", getOrganizationGrowth);
router.get("/analytics/crm-adoption", getCrmAdoption);
router.get("/analytics/ai-usage", getAiUsage);
router.get("/analytics/organization-adoption", getOrganizationAdoption);
router.get("/analytics/engagement", getEngagement);

module.exports = router;

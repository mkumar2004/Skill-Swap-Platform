const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const ctrl = require("../controller/superAdminAnalytics.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/analytics/overview", ctrl.handleOverview);
router.get("/analytics/users/growth", ctrl.handleUserGrowth);
router.get("/analytics/users/individual-vs-org", ctrl.handleIndividualVsOrg);
router.get("/analytics/organizations/trends", ctrl.handleOrganizationTrends);
router.get("/analytics/employees/growth", ctrl.handleEmployeeGrowth);
router.get("/analytics/engagement", ctrl.handleEngagement);
router.get("/analytics/subscriptions", ctrl.handleSubscriptions);
router.get("/analytics/historical", ctrl.handleHistorical);

module.exports = router;


const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  getAllOrganizations,
  getOrganizationDetails,
  changeOrganizationStatus,
  getVerification,
  updateVerification,
  getMembers,
  getSubscription,
  getActivity,
} = require("../controller/superAdminOrganizations.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/organizations", getAllOrganizations);
router.get("/organizations/:organizationId", getOrganizationDetails);
router.patch("/organizations/:organizationId/status", changeOrganizationStatus);
router.get("/organizations/:organizationId/verification", getVerification);
router.patch("/organizations/:organizationId/verification", updateVerification);
router.get("/organizations/:organizationId/members", getMembers);
router.get("/organizations/:organizationId/subscription", getSubscription);
router.get("/organizations/:organizationId/activity", getActivity);

module.exports = router;


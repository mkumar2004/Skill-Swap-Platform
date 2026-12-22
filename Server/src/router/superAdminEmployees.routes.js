const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  getAllEmployees,
  getStatistics,
  getDepartments,
  getEmployeeDetails,
  getMemberships,
  getActivity,
} = require("../controller/superAdminEmployees.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/employees", getAllEmployees);
router.get("/employees/statistics", getStatistics);
router.get("/employees/departments", getDepartments);
router.get("/employees/:userId", getEmployeeDetails);
router.get("/employees/:userId/memberships", getMemberships);
router.get("/employees/:userId/activity", getActivity);

module.exports = router;


const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  getAllUsers,
  getUserDetails,
  changeUserStatus,
  getActivity,
} = require("../controller/superAdminUsers.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/users", getAllUsers);
router.get("/users/:userId", getUserDetails);
router.patch("/users/:userId/status", changeUserStatus);
router.get("/users/:userId/activity", getActivity);

module.exports = router;


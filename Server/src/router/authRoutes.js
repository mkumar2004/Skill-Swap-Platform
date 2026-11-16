const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload.middleware");
const {
  register,
  login,
  switchOrganization,
  getMe,
  invite,
  acceptInvitation,
  logout,
} = require("../controller/authcontrolers");

const {
  authenticate,
  requireOrganization,
  requirePermission,
} = require("../middleware/auth.middleware");

// Public routes
router.post("/register", upload.single("photo"), register);
router.post("/login", login);
router.post("/logout", logout);

// Protected routes (require valid JWT)
router.get("/me", authenticate, getMe);
router.post("/switch-org", authenticate, switchOrganization);
router.post("/invitations/accept", authenticate, acceptInvitation);

// Protected organization-scoped routes (require active membership + permission)
router.post(
  "/invitations",
  authenticate,
  requireOrganization(),
  requirePermission("users.invite"),
  invite
);

module.exports = router;

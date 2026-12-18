const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const { isAdminEmail } = require("../Config/admin.config");
const { sendSuperAdminLoginOtpEmail } = require("../services/email.service");
const { generateAuthToken } = require("../services/auth.service");
const { User } = require("../model/auth");

const upload = require("../middleware/upload.middleware");
const {
  register,
  registerIndividual,
  verifyEmail,
  resendVerification,
  verificationStatus,
  login,
  selectOrganization,
  forgotPassword,
  resetPassword,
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
router.post("/register/individual", registerIndividual);
router.post("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerification);
router.post("/verification-status", verificationStatus);
router.get("/verification-status", verificationStatus);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/login", login);
router.post("/logout", logout);

// Super Admin passwordless OTP login
const superAdminOtpStore = new Map();

router.post("/super-admin/resend-otp", async (req, res) => {
  try {
    const normalizedEmail = String(req.body?.email || "").trim().toLowerCase();
    if (!isAdminEmail(normalizedEmail)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Not a configured Super Admin email.",
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    superAdminOtpStore.set(normalizedEmail, {
      otpHash,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    await sendSuperAdminLoginOtpEmail({
      to: normalizedEmail,
      fullName: "Super Admin",
      otp,
      expiresMinutes: 5,
    });

    return res.status(200).json({
      success: true,
      message: "Super Admin verification code sent.",
    });
  } catch (err) {
    return res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || "Failed to send Super Admin verification code.",
    });
  }
});

router.post("/super-admin/verify-otp", async (req, res) => {
  try {
    const normalizedEmail = String(req.body?.email || "").trim().toLowerCase();
    const cleanOtp = String(req.body?.otp || "").trim();

    if (!isAdminEmail(normalizedEmail)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Not a configured Super Admin email.",
      });
    }

    const record = superAdminOtpStore.get(normalizedEmail);
    if (!record || record.expiresAt < Date.now()) {
      superAdminOtpStore.delete(normalizedEmail);
      return res.status(400).json({
        success: false,
        message: "Verification code has expired. Please request a new one.",
      });
    }

    const incomingHash = crypto
      .createHash("sha256")
      .update(cleanOtp)
      .digest("hex");
    if (incomingHash !== record.otpHash) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification code.",
      });
    }

    superAdminOtpStore.delete(normalizedEmail);

    const userDoc = await User.findOne({ email: normalizedEmail });
    const userId = userDoc?._id ? String(userDoc._id) : normalizedEmail;
    const accessToken = generateAuthToken(
      { _id: userId },
      { accountType: "PLATFORM_ADMIN", role: "PLATFORM_ADMIN" }
    );

    return res.status(200).json({
      success: true,
      message: "Super Admin verified",
      data: {
        accessToken,
        tokenType: "Bearer",
        user: {
          id: userId,
          fullName: userDoc?.name || "Super Admin",
          email: normalizedEmail,
          accountType: "PLATFORM_ADMIN",
        },
        accountType: "PLATFORM_ADMIN",
        role: "PLATFORM_ADMIN",
        portal: "ADMIN",
        redirectTo: "/admin/dashboard",
      },
    });
  } catch (err) {
    return res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || "Super Admin verification failed.",
    });
  }
});

// Protected routes (require valid JWT)
router.get("/me", authenticate, getMe);
router.post("/select-organization", authenticate, selectOrganization);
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

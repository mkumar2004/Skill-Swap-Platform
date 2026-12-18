const express = require("express");
const router = express.Router();
const { isAdminEmail } = require("../Config/admin.config");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/check-email", (req, res) => {
  const normalizedEmail = String(req.body?.email || "").trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res.status(400).json({
      success: false,
      message: "Valid email is required.",
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      isSuperAdmin: isAdminEmail(normalizedEmail),
    },
  });
});

module.exports = router;


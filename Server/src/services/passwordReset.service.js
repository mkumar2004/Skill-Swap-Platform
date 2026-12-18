const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { User } = require("../model/auth");
const PasswordReset = require("../model/passwordReset");
const { getEmailConfig } = require("../Config/email.config");
const { sendPasswordResetEmail } = require("./email.service");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_EXPIRES_MINUTES = 15;
const RESET_COOLDOWN_SECONDS = 60;

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function hashResetToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken)).digest("hex");
}

function validatePasswordStrength(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw createHttpError("Password must be at least 8 characters long", 400);
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    throw createHttpError(
      "Password must include uppercase, lowercase, and a number",
      400
    );
  }
}

/**
 * Request a password reset link. Always returns a generic success message
 * so account existence is never exposed.
 */
async function requestPasswordReset({ email }) {
  const normalizedEmail = String(email || "").toLowerCase().trim();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw createHttpError("Valid email is required", 400);
  }

  const genericMessage =
    "If an account exists with this email, password reset instructions have been sent.";

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    return { message: genericMessage };
  }

  const latest = await PasswordReset.findOne({
    user: user._id,
    usedAt: null,
  }).sort({ createdAt: -1 });

  if (latest) {
    const elapsedSeconds =
      (Date.now() - latest.lastRequestedAt.getTime()) / 1000;
    if (elapsedSeconds < RESET_COOLDOWN_SECONDS) {
      return { message: genericMessage };
    }
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + RESET_EXPIRES_MINUTES * 60 * 1000);

  await PasswordReset.create({
    user: user._id,
    email: normalizedEmail,
    tokenHash,
    expiresAt,
    lastRequestedAt: now,
  });

  const config = getEmailConfig();
  const baseUrl = config.appUrl.replace(/\/+$/, "");
  const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

  await sendPasswordResetEmail({
    to: normalizedEmail,
    fullName: user.name,
    resetUrl,
    expiresMinutes: RESET_EXPIRES_MINUTES,
  });

  return { message: genericMessage };
}

/**
 * Reset password using a valid, unused, unexpired token.
 */
async function resetPassword({ token, newPassword }) {
  const cleanToken = String(token || "").trim();
  if (!cleanToken) {
    throw createHttpError("Reset token is required", 400);
  }
  validatePasswordStrength(newPassword);

  const tokenHash = hashResetToken(cleanToken);
  const resetRecord = await PasswordReset.findOne({ tokenHash });

  if (!resetRecord || resetRecord.usedAt) {
    throw createHttpError("Invalid or already used reset token", 400);
  }

  if (resetRecord.expiresAt.getTime() < Date.now()) {
    throw createHttpError("Reset token has expired", 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await User.updateOne(
    { _id: resetRecord.user },
    { $set: { passwordHash } }
  );

  // Mark this token used and invalidate any other outstanding tokens
  await PasswordReset.updateMany(
    { user: resetRecord.user, usedAt: null },
    { $set: { usedAt: new Date() } }
  );

  return { message: "Password has been reset successfully." };
}

module.exports = {
  requestPasswordReset,
  resetPassword,
  hashResetToken,
};


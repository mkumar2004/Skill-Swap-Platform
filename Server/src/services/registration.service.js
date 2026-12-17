const crypto = require("crypto");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, Organization, Membership, Profile } = require("../model/auth");
const PendingRegistration = require("../model/pendingRegistration");
const { getEmailConfig } = require("../config/email.config");
const { isAdminEmail } = require("../config/admin.config");
const { sendVerificationEmail } = require("./email.service");
const { createDefaultRolesForOrganization } = require("./role.service");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function normalizeEmail(email) {
  return String(email || "").toLowerCase().trim();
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

function generateSixDigitOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOtp(otp) {
  return crypto.createHash("sha256").update(String(otp)).digest("hex");
}

function safeCompareHash(a, b) {
  const bufA = Buffer.from(String(a), "utf8");
  const bufB = Buffer.from(String(b), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Step 1: Initiate registration, store pending record, and send 6-digit OTP.
 */
async function initiateRegistration({
  fullName,
  email,
  password,
  organizationName,
}) {
  if (!fullName || !String(fullName).trim()) {
    throw createHttpError("Full name is required", 400);
  }
  const normalizedEmail = normalizeEmail(email);
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw createHttpError("Valid email is required", 400);
  }
  if (isAdminEmail(normalizedEmail)) {
    throw createHttpError(
      "This email address is reserved for Platform Admin accounts.",
      403
    );
  }
  if (!organizationName || !String(organizationName).trim()) {
    throw createHttpError("Organization name is required", 400);
  }
  validatePasswordStrength(password);

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw createHttpError("Email already registered", 409);
  }

  const config = getEmailConfig();
  const passwordHash = await bcrypt.hash(password, 12);
  const otp = generateSixDigitOtp();
  const otpHash = hashOtp(otp);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.expiresMinutes * 60 * 1000);

  await PendingRegistration.findOneAndUpdate(
    { email: normalizedEmail },
    {
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      passwordHash,
      organizationName: String(organizationName).trim(),
      accountType: "ORGANIZATION",
      otpHash,
      expiresAt,
      attempts: 0,
      lastSentAt: now,
      status: "PENDING",
      consumedAt: null,
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  await sendVerificationEmail({
    to: normalizedEmail,
    fullName: String(fullName).trim(),
    otp,
    expiresMinutes: config.expiresMinutes,
  });

  return {
    email: normalizedEmail,
    expiresInMinutes: config.expiresMinutes,
  };
}

/**
 * Step 1b: Initiate individual user registration (no organization).
 */
async function initiateIndividualRegistration({ fullName, email, password }) {
  if (!fullName || !String(fullName).trim()) {
    throw createHttpError("Full name is required", 400);
  }
  const normalizedEmail = normalizeEmail(email);
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw createHttpError("Valid email is required", 400);
  }
  if (isAdminEmail(normalizedEmail)) {
    throw createHttpError(
      "This email address is reserved for Platform Admin accounts.",
      403
    );
  }
  validatePasswordStrength(password);

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw createHttpError("Email already registered", 409);
  }

  const config = getEmailConfig();
  const passwordHash = await bcrypt.hash(password, 12);
  const otp = generateSixDigitOtp();
  const otpHash = hashOtp(otp);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.expiresMinutes * 60 * 1000);

  await PendingRegistration.findOneAndUpdate(
    { email: normalizedEmail },
    {
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      passwordHash,
      organizationName: "",
      accountType: "INDIVIDUAL",
      otpHash,
      expiresAt,
      attempts: 0,
      lastSentAt: now,
      status: "PENDING",
      consumedAt: null,
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  await sendVerificationEmail({
    to: normalizedEmail,
    fullName: String(fullName).trim(),
    otp,
    expiresMinutes: config.expiresMinutes,
  });

  return {
    email: normalizedEmail,
    expiresInMinutes: config.expiresMinutes,
  };
}

/**
 * Step 2: Verify OTP atomically, activate user, and (for ORGANIZATION) create org & OWNER membership.
 */
async function verifyEmailOtp({ email, otp }) {
  const normalizedEmail = normalizeEmail(email);
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw createHttpError("Valid email is required", 400);
  }
  if (isAdminEmail(normalizedEmail)) {
    throw createHttpError(
      "This email address is reserved for Platform Admin accounts.",
      403
    );
  }
  const cleanOtp = String(otp || "").trim();
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw createHttpError("Valid 6-digit OTP is required", 400);
  }

  const config = getEmailConfig();
  const pending = await PendingRegistration.findOne({ email: normalizedEmail });

  if (!pending) {
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw createHttpError("Email is already verified", 409);
    }
    throw createHttpError("No pending registration found for this email", 404);
  }

  if (pending.status === "VERIFIED") {
    throw createHttpError("Email is already verified", 409);
  }

  if (pending.expiresAt.getTime() < Date.now()) {
    await PendingRegistration.updateOne(
      { _id: pending._id, status: "PENDING" },
      { $set: { status: "EXPIRED" } }
    );
    throw createHttpError("Verification code has expired", 400);
  }

  if (pending.attempts >= config.maxAttempts) {
    throw createHttpError(
      "Maximum verification attempts exceeded. Please request a new code.",
      429
    );
  }

  const incomingHash = hashOtp(cleanOtp);
  if (!safeCompareHash(incomingHash, pending.otpHash)) {
    await PendingRegistration.updateOne(
      { _id: pending._id },
      { $inc: { attempts: 1 } }
    );
    throw createHttpError("Invalid verification code", 400);
  }

  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
  } catch (err) {
    session = null;
  }

  try {
    // Atomic lock to prevent concurrent double-activation
    const locked = await PendingRegistration.findOneAndUpdate(
      { _id: pending._id, status: "PENDING" },
      { $set: { status: "VERIFIED", consumedAt: new Date() } },
      session
        ? { returnDocument: "after", session }
        : { returnDocument: "after" }
    );

    if (!locked) {
      throw createHttpError("Registration already verified", 409);
    }

    const existingUser = await User.findOne({ email: locked.email }).session(
      session
    );
    if (existingUser) {
      throw createHttpError("Email already registered", 409);
    }

    const userDoc = new User({
      name: locked.fullName,
      email: locked.email,
      passwordHash: locked.passwordHash,
      photo: "",
    });
    await userDoc.save(session ? { session } : undefined);

    const profileDoc = new Profile({ user: userDoc._id });
    await profileDoc.save(session ? { session } : undefined);

    let organization = null;
    let membership = null;

    if (locked.accountType !== "INDIVIDUAL") {
      const cleanName = locked.organizationName.trim();
      let baseSlug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (!baseSlug) baseSlug = "company";

      let slug = baseSlug;
      let counter = 1;
      while (await Organization.findOne({ slug }).session(session)) {
        slug = `${baseSlug}-${counter++}`;
      }

      const orgDoc = new Organization({
        name: cleanName,
        slug,
        email: locked.email,
        owner: userDoc._id,
      });
      await orgDoc.save(session ? { session } : undefined);

      const roleDocs = await createDefaultRolesForOrganization(
        orgDoc._id,
        session
      );
      const ownerRole =
        roleDocs.OWNER ||
        roleDocs.Owner ||
        roleDocs.Admin ||
        Object.values(roleDocs)[0];

      const membershipDoc = new Membership({
        user: userDoc._id,
        organization: orgDoc._id,
        role: ownerRole._id,
        status: "active",
      });
      await membershipDoc.save(session ? { session } : undefined);

      organization = {
        id: orgDoc._id,
        name: orgDoc.name,
        slug: orgDoc.slug,
      };
      membership = {
        id: membershipDoc._id,
        role: ownerRole.name,
        status: membershipDoc.status,
      };
    }

    // Delete pending registration only after all operations succeed
    await PendingRegistration.deleteOne(
      { _id: locked._id },
      session ? { session } : undefined
    );

    if (session) {
      await session.commitTransaction();
    }

    const token = jwt.sign(
      { userId: userDoc._id },
      process.env.JWT_SECRET || "fallback_secret_change_me",
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    return {
      user: {
        id: userDoc._id,
        name: userDoc.name,
        email: userDoc.email,
        photo: userDoc.photo,
        accountType: locked.accountType || "ORGANIZATION",
      },
      organization,
      membership,
      token,
    };
  } catch (err) {
    if (session) {
      await session.abortTransaction();
    }
    throw err;
  } finally {
    if (session) {
      session.endSession();
    }
  }
}

/**
 * Step 3: Resend verification OTP with cooldown enforcement.
 */
async function resendVerificationOtp({ email }) {
  const normalizedEmail = normalizeEmail(email);
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw createHttpError("Valid email is required", 400);
  }
  if (isAdminEmail(normalizedEmail)) {
    throw createHttpError(
      "This email address is reserved for Platform Admin accounts.",
      403
    );
  }

  const pending = await PendingRegistration.findOne({ email: normalizedEmail });
  if (!pending) {
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw createHttpError("Email is already verified", 409);
    }
    throw createHttpError("No pending registration found for this email", 404);
  }

  if (pending.status === "VERIFIED") {
    throw createHttpError("Email is already verified", 409);
  }

  const config = getEmailConfig();
  const elapsedSeconds = (Date.now() - pending.lastSentAt.getTime()) / 1000;
  if (elapsedSeconds < config.resendCooldownSeconds) {
    const waitSeconds = Math.ceil(config.resendCooldownSeconds - elapsedSeconds);
    throw createHttpError(
      `Please wait ${waitSeconds} seconds before requesting a new code.`,
      429
    );
  }

  const otp = generateSixDigitOtp();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.expiresMinutes * 60 * 1000);

  await PendingRegistration.updateOne(
    { _id: pending._id },
    {
      $set: {
        otpHash: hashOtp(otp),
        expiresAt,
        attempts: 0,
        lastSentAt: now,
        status: "PENDING",
      },
    }
  );

  await sendVerificationEmail({
    to: normalizedEmail,
    fullName: pending.fullName,
    otp,
    expiresMinutes: config.expiresMinutes,
  });

  return {
    email: normalizedEmail,
    expiresInMinutes: config.expiresMinutes,
  };
}

/**
 * Step 4: Check verification status without exposing sensitive fields.
 */
async function getVerificationStatus({ email }) {
  const normalizedEmail = normalizeEmail(email);
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw createHttpError("Valid email is required", 400);
  }
  if (isAdminEmail(normalizedEmail)) {
    throw createHttpError(
      "This email address is reserved for Platform Admin accounts.",
      403
    );
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return {
      verificationRequired: false,
      isVerified: true,
      isExpired: false,
    };
  }

  const pending = await PendingRegistration.findOne({ email: normalizedEmail });
  if (!pending) {
    return {
      verificationRequired: false,
      isVerified: false,
      isExpired: false,
    };
  }

  const isExpired =
    pending.status === "EXPIRED" || pending.expiresAt.getTime() < Date.now();

  return {
    verificationRequired: pending.status === "PENDING" && !isExpired,
    isVerified: pending.status === "VERIFIED",
    isExpired,
  };
}

module.exports = {
  initiateRegistration,
  initiateIndividualRegistration,
  verifyEmailOtp,
  resendVerificationOtp,
  getVerificationStatus,
};


const { getEmailConfig } = require("../Config/email.config");
const { getSmtpTransporter } = require("../Config/email.transport");
const {
  buildVerificationEmail,
} = require("../templates/verification-email.template");
const { isAdminEmail } = require("../Config/admin.config");
const {
  buildPasswordResetEmail,
} = require("../templates/password-reset-email.template");
const {
  buildSuperAdminLoginOtpEmail,
} = require("../templates/superAdminLoginOtp.template");

/**
 * Reusable email delivery service backed by Nodemailer + SMTP.
 * Never logs SMTP passwords or OTP values.
 */
async function sendVerificationEmail(
  { to, fullName, otp, expiresMinutes },
  customTransporter = null
) {
  const config = getEmailConfig();

  if (!customTransporter && !config.isConfigured) {
    console.error(
      "[EmailService] Email delivery failed: SMTP credentials or EMAIL_FROM are not configured."
    );
    const err = new Error(
      "Email service is not configured. Please contact support."
    );
    err.statusCode = 503;
    throw err;
  }

  const transporter = customTransporter || getSmtpTransporter();
  if (!transporter) {
    const err = new Error(
      "Email service is not configured. Please contact support."
    );
    err.statusCode = 503;
    throw err;
  }

  const { subject, html, text } = buildVerificationEmail({
    fullName,
    otp,
    expiresMinutes: expiresMinutes || config.expiresMinutes,
    appName: config.appName,
  });

  try {
    const info = await transporter.sendMail({
      from: config.fromAddress || "Kairo <noreply@kairo.local>",
      to,
      subject,
      html,
      text,
    });

    return { messageId: info?.messageId || null };
  } catch (err) {
    console.error(
      "[EmailService] SMTP delivery error:",
      err.code || err.message
    );
    const deliveryError = new Error("Failed to send verification email.");
    deliveryError.statusCode = 502;
    throw deliveryError;
  }
}

async function sendPasswordResetEmail(
  { to, fullName, resetUrl, expiresMinutes = 15 },
  customTransporter = null
) {
  const config = getEmailConfig();

  if (!customTransporter && !config.isConfigured) {
    console.error(
      "[EmailService] Email delivery failed: SMTP credentials or EMAIL_FROM are not configured."
    );
    const err = new Error(
      "Email service is not configured. Please contact support."
    );
    err.statusCode = 503;
    throw err;
  }

  const transporter = customTransporter || getSmtpTransporter();
  if (!transporter) {
    const err = new Error(
      "Email service is not configured. Please contact support."
    );
    err.statusCode = 503;
    throw err;
  }

  const { subject, html, text } = buildPasswordResetEmail({
    fullName,
    resetUrl,
    expiresMinutes,
    appName: `${config.appName} CRM`,
  });

  try {
    const info = await transporter.sendMail({
      from: config.fromAddress || "Kairo <noreply@kairo.local>",
      to,
      subject,
      html,
      text,
    });

    return { messageId: info?.messageId || null };
  } catch (err) {
    console.error(
      "[EmailService] SMTP delivery error:",
      err.code || err.message
    );
    const deliveryError = new Error("Failed to send password reset email.");
    deliveryError.statusCode = 502;
    throw deliveryError;
  }
}

async function sendSuperAdminLoginOtpEmail(
  { to, fullName, otp, expiresMinutes = 5 },
  customTransporter = null
) {
  if (!isAdminEmail(to)) {
    const err = new Error("Forbidden: Recipient is not a configured Super Admin.");
    err.statusCode = 403;
    throw err;
  }

  const config = getEmailConfig();

  if (!customTransporter && !config.isConfigured) {
    console.error(
      "[EmailService] Email delivery failed: SMTP credentials or EMAIL_FROM are not configured."
    );
    const err = new Error(
      "Email service is not configured. Please contact support."
    );
    err.statusCode = 503;
    throw err;
  }

  const transporter = customTransporter || getSmtpTransporter();
  if (!transporter) {
    const err = new Error(
      "Email service is not configured. Please contact support."
    );
    err.statusCode = 503;
    throw err;
  }

  const { subject, html, text } = buildSuperAdminLoginOtpEmail({
    fullName,
    otp,
    expiresMinutes,
    appName: `${config.appName} CRM`,
  });

  try {
    const info = await transporter.sendMail({
      from: config.fromAddress || "Kairo <noreply@kairo.local>",
      to,
      subject,
      html,
      text,
    });

    return { messageId: info?.messageId || null };
  } catch (err) {
    console.error(
      "[EmailService] SMTP delivery error:",
      err.code || err.message
    );
    const deliveryError = new Error(
      "Failed to send Super Admin verification email."
    );
    deliveryError.statusCode = 502;
    throw deliveryError;
  }
}

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendSuperAdminLoginOtpEmail,
};

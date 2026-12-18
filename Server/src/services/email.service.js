const { getEmailConfig } = require("../config/email.config");
const { getSmtpTransporter } = require("../config/email.transport");
const {
  buildVerificationEmail,
} = require("../templates/verification-email.template");
const {
  buildPasswordResetEmail,
} = require("../templates/password-reset-email.template");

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

module.exports = { sendVerificationEmail, sendPasswordResetEmail };

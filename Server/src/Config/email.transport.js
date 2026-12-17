const nodemailer = require("nodemailer");
const { getEmailConfig } = require("./email.config");

let cachedTransporter = null;
let cachedKey = null;

/**
 * Returns a reusable Nodemailer SMTP transporter.
 * Recreates the transporter only if SMTP config changes.
 */
function getSmtpTransporter() {
  const config = getEmailConfig();
  if (!config.isConfigured) {
    return null;
  }

  const key = `${config.smtpHost}:${config.smtpPort}:${config.smtpSecure}:${config.smtpUser}`;
  if (cachedTransporter && cachedKey === key) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpSecure,
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass,
    },
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === "production",
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  cachedKey = key;
  return cachedTransporter;
}

function resetSmtpTransporter() {
  cachedTransporter = null;
  cachedKey = null;
}

async function verifySmtpConnection() {
  const transporter = getSmtpTransporter();
  if (!transporter) {
    return { ok: false, reason: "SMTP credentials not configured" };
  }
  try {
    await transporter.verify();
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err.message };
  }
}

module.exports = {
  getSmtpTransporter,
  resetSmtpTransporter,
  verifySmtpConnection,
};


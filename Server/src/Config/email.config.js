/**
 * Centralized SMTP & OTP verification configuration.
 * Never hardcode credentials; all secrets are read from process.env.
 */
function getEmailConfig() {
  const smtpHost = (process.env.SMTP_HOST || "").trim();
  const smtpPort = Math.max(
    1,
    parseInt(process.env.SMTP_PORT || "587", 10) || 587
  );
  const smtpSecure =
    String(process.env.SMTP_SECURE || "false").toLowerCase() === "true" ||
    smtpPort === 465;
  const smtpUser = (process.env.SMTP_USER || "").trim();
  const smtpPass = process.env.SMTP_PASS || "";

  const fromEmail = (process.env.EMAIL_FROM || "").trim();
  const fromName = (process.env.EMAIL_FROM_NAME || "Kairo").trim();
  const appName = (process.env.APP_NAME || "Kairo").trim();
  const appUrl = (process.env.APP_URL || "http://localhost:5174").trim();

  const expiresMinutes = Math.max(
    1,
    parseInt(process.env.EMAIL_VERIFICATION_EXPIRES_MINUTES || "10", 10) || 10
  );
  const maxAttempts = Math.max(
    1,
    parseInt(process.env.EMAIL_VERIFICATION_MAX_ATTEMPTS || "5", 10) || 5
  );
  const resendCooldownSeconds = Math.max(
    10,
    parseInt(process.env.EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS || "60", 10) ||
      60
  );

  return {
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    fromEmail,
    fromName,
    fromAddress: fromEmail ? `${fromName} <${fromEmail}>` : "",
    appName,
    appUrl,
    expiresMinutes,
    maxAttempts,
    resendCooldownSeconds,
    isConfigured: Boolean(smtpHost && smtpUser && smtpPass && fromEmail),
  };
}

module.exports = { getEmailConfig };

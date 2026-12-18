const fs = require("fs");
const path = require("path");

const TEMPLATE_PATH = path.join(__dirname, "superAdminLoginOtpTemplate.html");

function buildSuperAdminLoginOtpEmail({
  fullName,
  otp,
  expiresMinutes = 5,
  appName = "Kairo CRM",
}) {
  const safeName = (fullName || "Super Admin").trim();
  const digits = String(otp).split("");
  const year = new Date().getFullYear();

  const otpBoxesHtml = digits
    .map(
      (digit) => `
      <td align="center" valign="middle" style="width:44px;height:52px;background-color:#FFFFFF;border:1px solid #E5E5E9;border-radius:10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:24px;font-weight:700;color:#111111;">
        ${digit}
      </td>`
    )
    .join('<td style="width:8px;"></td>');

  const rawHtml = fs.readFileSync(TEMPLATE_PATH, "utf8");
  const html = rawHtml
    .replace(/{{APP_NAME}}/g, appName)
    .replace(/{{FULL_NAME}}/g, safeName)
    .replace(/{{OTP_BOXES}}/g, otpBoxesHtml)
    .replace(/{{EXPIRES_MINUTES}}/g, String(expiresMinutes))
    .replace(/{{YEAR}}/g, String(year));

  const text = [
    `${appName} - Super Admin Login Verification Code`,
    "",
    `Hi ${safeName},`,
    "",
    `This verification code was requested for a Super Admin login to ${appName}:`,
    "",
    `    ${otp}`,
    "",
    `This code is valid for ${expiresMinutes} minutes.`,
    "",
    "Security warning: Do not share this verification code with anyone.",
    "",
    `© ${year} ${appName}. All rights reserved.`,
  ].join("\n");

  return {
    subject: "Super Admin Login Verification Code",
    html,
    text,
  };
}

module.exports = { buildSuperAdminLoginOtpEmail };


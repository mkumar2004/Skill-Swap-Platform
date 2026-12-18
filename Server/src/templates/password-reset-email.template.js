/**
 * Dedicated Kairo CRM Password Reset email template (HTML + plain-text fallback).
 * Inline CSS for Gmail, Outlook, and Apple Mail compatibility.
 */
function buildPasswordResetEmail({
  fullName,
  resetUrl,
  expiresMinutes = 15,
  appName = "Kairo CRM",
}) {
  const safeName = (fullName || "there").trim();
  const year = new Date().getFullYear();

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Your ${appName} Password</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F4F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111111;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F4F5;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background-color:#FFFFFF;border:1px solid #E5E5E9;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:32px 32px 24px 32px;">
              <!-- Logo & Wordmark -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:28px;">
                <tr>
                  <td align="center" valign="middle" style="width:32px;height:32px;background-color:#111111;border-radius:8px;color:#FFFFFF;font-size:16px;font-weight:700;">
                    K
                  </td>
                  <td style="padding-left:10px;font-size:16px;font-weight:600;color:#111111;letter-spacing:-0.02em;">
                    ${appName}
                  </td>
                </tr>
              </table>

              <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:600;line-height:1.25;color:#111111;letter-spacing:-0.02em;">
                Password Reset Request
              </h1>

              <p style="margin:0 0 8px 0;font-size:14px;line-height:1.6;color:#3F3F46;">
                Hi ${safeName},
              </p>

              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#52525B;">
                We received a request to reset the password for your ${appName} account. Click the button below to choose a new password.
              </p>

              <!-- Reset Password Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center" style="border-radius:10px;background-color:#2563EB;">
                    <a href="${resetUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:10px;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 12px 0;font-size:13px;line-height:1.5;color:#52525B;">
                This link expires in <strong style="color:#111111;">${expiresMinutes} minutes</strong> and can only be used once.
              </p>

              <p style="margin:0;font-size:12.5px;line-height:1.5;color:#71717A;">
                If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#FAFAFA;border-top:1px solid #E5E5E9;font-size:12px;color:#71717A;">
              &copy; ${year} ${appName}. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `${appName} - Password Reset Request`,
    "",
    `Hi ${safeName},`,
    "",
    `We received a request to reset the password for your ${appName} account.`,
    `Open the link below to choose a new password (expires in ${expiresMinutes} minutes):`,
    "",
    resetUrl,
    "",
    "If you did not request a password reset, you can safely ignore this email.",
    "",
    `© ${year} ${appName}. All rights reserved.`,
  ].join("\n");

  return {
    subject: `Reset Your ${appName} Password`,
    html,
    text,
  };
}

module.exports = { buildPasswordResetEmail };


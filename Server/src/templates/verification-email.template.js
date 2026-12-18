/**
 * Generates the Kairo verification email (HTML + plain-text fallback).
 * Uses inline CSS for compatibility with Gmail, Outlook, and Apple Mail.
 */
function buildVerificationEmail({
  fullName,
  otp,
  expiresMinutes = 10,
  appName = "Kairo",
  copyUrl = "",
}) {
  const safeName = (fullName || "there").trim();
  const digits = String(otp).split("");
  const year = new Date().getFullYear();

  const digitBoxesHtml = digits
    .map(
      (digit) => `
      <td align="center" valign="middle" style="width:44px;height:52px;background-color:#FFFFFF;border:1px solid #E5E5E9;border-radius:10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:24px;font-weight:700;color:#111111;letter-spacing:0;">
        ${digit}
      </td>`
    )
    .join('<td style="width:8px;"></td>');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your ${appName} verification code</title>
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
                Verify your email address
              </h1>

              <p style="margin:0 0 8px 0;font-size:14px;line-height:1.6;color:#3F3F46;">
                Hi ${safeName},
              </p>

              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#52525B;">
                Enter the six-digit verification code below to finish creating your ${appName} account.
              </p>

              <!-- Selectable OTP container -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAFAFA;border:1px solid #E5E5E9;border-radius:12px;padding:20px 16px;margin-bottom:16px;">
                <tr>
                  <td align="center">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        ${digitBoxesHtml}
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top:16px;">
                    <a href="${copyUrl || "#"}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 24px;background-color:#2563EB;border-radius:8px;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;letter-spacing:0.01em;">
                      Copy Code
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 12px 0;font-size:13px;line-height:1.5;color:#52525B;">
                This code expires in <strong style="color:#111111;">${expiresMinutes} minutes</strong>.
              </p>

              <p style="margin:0;font-size:12.5px;line-height:1.5;color:#71717A;">
                If you didn&apos;t request this code, you can safely ignore this email. Never share your verification code with anyone.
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
    `${appName} - Verify your email address`,
    "",
    `Hi ${safeName},`,
    "",
    `Enter this six-digit verification code to finish creating your ${appName} account:`,
    "",
    `    ${otp}`,
    "",
    `This code expires in ${expiresMinutes} minutes.`,
    "",
    "If you didn't request this code, you can safely ignore this email. Never share your verification code with anyone.",
    "",
    `© ${year} ${appName}. All rights reserved.`,
  ].join("\n");

  return {
    subject: `Your ${appName} verification code`,
    html,
    text,
  };
}

module.exports = { buildVerificationEmail };


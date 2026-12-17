/**
 * Platform Super Admin allowlist configuration.
 * Reads comma-separated ADMIN_EMAILS from process.env, trims & lowercases them.
 */
function getAdminEmails() {
  const raw = process.env.ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function isAdminEmail(email) {
  if (!email) return false;
  const normalized = String(email).trim().toLowerCase();
  return getAdminEmails().includes(normalized);
}

module.exports = { getAdminEmails, isAdminEmail };


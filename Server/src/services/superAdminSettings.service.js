const {
  PlatformSettings,
  PlatformAuditLog,
} = require("../model/Platform_Management");

const CATEGORY_MAP = {
  general: "GENERAL",
  registration: "REGISTRATION",
  security: "SECURITY",
  notifications: "NOTIFICATION",
  features: "GENERAL",
  maintenance: "GENERAL",
};

const ALLOWED_CATEGORIES = Object.keys(CATEGORY_MAP);

const DEFAULT_SETTINGS = {
  general: {
    platformName: { value: "Kairo CRM", type: "string", description: "Platform display name" },
    platformDescription: { value: "Intelligent CRM workspace for modern teams", type: "string", description: "Platform description" },
    supportEmail: { value: "", type: "string", description: "Public support contact email" },
    defaultTimezone: { value: "Asia/Kolkata", type: "string", description: "Default platform timezone" },
    defaultLocale: { value: "en", type: "string", description: "Default platform locale" },
  },
  registration: {
    registrationEnabled: { value: true, type: "boolean", description: "Global registration toggle" },
    individualRegistrationEnabled: { value: true, type: "boolean", description: "Allow individual user registration" },
    organizationRegistrationEnabled: { value: true, type: "boolean", description: "Allow organization registration" },
    emailVerificationRequired: { value: true, type: "boolean", description: "Require email OTP verification" },
  },
  security: {
    passwordMinLength: { value: 8, type: "number", description: "Minimum password length" },
    otpExpiresMinutes: { value: 10, type: "number", description: "Email OTP expiration in minutes" },
    otpMaxAttempts: { value: 5, type: "number", description: "Maximum OTP verification attempts" },
    resendCooldownSeconds: { value: 60, type: "number", description: "OTP resend cooldown in seconds" },
  },
  notifications: {
    emailNotificationsEnabled: { value: true, type: "boolean", description: "Enable platform email notifications" },
    securityAlertsEnabled: { value: true, type: "boolean", description: "Enable security alert notifications" },
  },
  features: {
    aiInsightsEnabled: { value: true, type: "boolean", description: "Enable AI insights module" },
    crossOrgEnquiriesEnabled: { value: true, type: "boolean", description: "Enable cross-organization enquiries" },
  },
  maintenance: {
    maintenanceMode: { value: false, type: "boolean", description: "Enable maintenance mode" },
    maintenanceMessage: { value: "We are performing scheduled maintenance. Please check back soon.", type: "string", description: "Displayed maintenance message" },
    maintenanceStartAt: { value: null, type: "nullableString", description: "Optional maintenance start UTC ISO timestamp" },
    maintenanceEndAt: { value: null, type: "nullableString", description: "Optional maintenance end UTC ISO timestamp" },
  },
};

const KEY_TO_CATEGORY = {};
Object.entries(DEFAULT_SETTINGS).forEach(([cat, fields]) => {
  Object.keys(fields).forEach((k) => {
    KEY_TO_CATEGORY[k] = cat;
  });
});

let settingsCache = null;

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function validateCategory(category) {
  const key = String(category || "").trim().toLowerCase();
  if (!ALLOWED_CATEGORIES.includes(key)) {
    throw createHttpError(
      `Invalid category. Allowed categories: ${ALLOWED_CATEGORIES.join(", ")}.`,
      400
    );
  }
  return key;
}

function validateValueType(key, value, expectedType) {
  if (expectedType === "boolean" && typeof value !== "boolean") {
    throw createHttpError(`Setting '${key}' must be a boolean.`, 400);
  }
  if (expectedType === "number" && (typeof value !== "number" || Number.isNaN(value) || value < 1)) {
    throw createHttpError(`Setting '${key}' must be a positive number.`, 400);
  }
  if (expectedType === "string" && typeof value !== "string") {
    throw createHttpError(`Setting '${key}' must be a string.`, 400);
  }
  if (expectedType === "nullableString" && value !== null && typeof value !== "string") {
    throw createHttpError(`Setting '${key}' must be a string or null.`, 400);
  }
}

async function loadGroupedSettings() {
  if (settingsCache) return settingsCache;

  const docs = await PlatformSettings.find({})
    .select("key value category updatedAt updatedBy")
    .lean();

  const grouped = {};
  Object.entries(DEFAULT_SETTINGS).forEach(([cat, fields]) => {
    grouped[cat] = {};
    Object.entries(fields).forEach(([k, meta]) => {
      grouped[cat][k] = meta.value;
    });
  });

  docs.forEach((doc) => {
    const cat = KEY_TO_CATEGORY[doc.key];
    if (cat && grouped[cat]) {
      grouped[cat][doc.key] = doc.value;
    }
  });

  settingsCache = grouped;
  return grouped;
}

function invalidateSettingsCache() {
  settingsCache = null;
}

async function getAllSettings() {
  return loadGroupedSettings();
}

async function getSettingsByCategory(category) {
  const cat = validateCategory(category);
  const all = await loadGroupedSettings();
  return {
    category: cat,
    settings: all[cat],
  };
}

async function applyUpdates({ updates, actor, ipAddress = "", userAgent = "", requestId = "", expectedCategory = null }) {
  if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
    throw createHttpError("Request body must be a JSON object of settings.", 400);
  }

  const keys = Object.keys(updates);
  if (keys.length === 0) {
    throw createHttpError("No settings provided to update.", 400);
  }

  const current = await loadGroupedSettings();
  const changes = {};
  const ops = [];

  for (const key of keys) {
    const cat = KEY_TO_CATEGORY[key];
    if (!cat) {
      throw createHttpError(`Unknown or unsupported setting: '${key}'.`, 400);
    }
    if (expectedCategory && cat !== expectedCategory) {
      throw createHttpError(
        `Setting '${key}' does not belong to category '${expectedCategory}'.`,
        400
      );
    }

    const meta = DEFAULT_SETTINGS[cat][key];
    const nextVal = updates[key];
    validateValueType(key, nextVal, meta.type);

    const prevVal = current[cat][key];
    changes[key] = { from: prevVal, to: nextVal };

    ops.push(
      PlatformSettings.findOneAndUpdate(
        { key },
        {
          $set: {
            key,
            value: nextVal,
            category: CATEGORY_MAP[cat],
            description: meta.description,
            isEditable: true,
            updatedBy: actor._id || actor.id,
          },
        },
        { upsert: true, returnDocument: "after" }
      )
    );
  }

  await Promise.all(ops);
  invalidateSettingsCache();

  await PlatformAuditLog.create({
    actor: actor._id || actor.id,
    action: expectedCategory
      ? `SETTINGS_${expectedCategory.toUpperCase()}_UPDATED`
      : "SETTINGS_UPDATED",
    resourceType: "PlatformSettings",
    resourceId: null,
    description: expectedCategory
      ? `Updated ${expectedCategory} platform settings`
      : "Updated platform settings",
    changes,
    ipAddress,
    userAgent,
    requestId,
    status: "SUCCESS",
  });

  const refreshed = await loadGroupedSettings();
  return expectedCategory
    ? { category: expectedCategory, settings: refreshed[expectedCategory] }
    : refreshed;
}

module.exports = {
  getAllSettings,
  getSettingsByCategory,
  updateSettings: (args) => applyUpdates(args),
  updateSettingsByCategory: (args) =>
    applyUpdates({ ...args, expectedCategory: validateCategory(args.category) }),
  invalidateSettingsCache,
  ALLOWED_CATEGORIES,
};


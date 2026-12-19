const mongoose = require("mongoose");
const { User, Membership, Profile } = require("../model/auth");
const {
  PlatformAuditLog,
  SecurityEvent,
} = require("../model/Platform_Management");
const { isAdminEmail } = require("../Config/admin.config");

const ALLOWED_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"];
const ALLOWED_ACCOUNT_TYPES = ["INDIVIDUAL", "ORGANIZATION"];
const ALLOWED_SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1, createdAt: -1 },
  name_desc: { name: -1, createdAt: -1 },
};
const ALLOWED_ACTIVITY_TYPES = [
  "REGISTRATION",
  "LOGIN",
  "LOGOUT",
  "FAILED_LOGIN",
  "PASSWORD_RESET",
  "ACCOUNT_LOCKED",
  "STATUS_CHANGE",
  "ADMIN_ACTION",
];

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parsePositiveInt(raw, fallback, { min = 1, max = 100 } = {}) {
  if (raw === undefined || raw === "") return fallback;
  const num = Number(raw);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw createHttpError(
      `Invalid pagination parameter. Must be an integer between ${min} and ${max}.`,
      400
    );
  }
  return num;
}

function parseDateParam(raw, label) {
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(`Invalid ${label} date.`, 400);
  }
  return date;
}

function assertValidObjectId(id, label = "userId") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(`Invalid ${label}.`, 400);
  }
  return new mongoose.Types.ObjectId(id);
}

function resolveUserStatus(user) {
  if (user.status && ALLOWED_STATUSES.includes(user.status)) {
    return user.status;
  }
  return user.isActive === false ? "INACTIVE" : "ACTIVE";
}

/**
 * List all platform users with pagination, search, filters, and sorting.
 * Ensures users with multiple memberships are returned exactly once.
 */
async function listUsers(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortKey = String(query.sort || "newest").trim();
  const sortStage = ALLOWED_SORTS[sortKey];
  if (!sortStage) {
    throw createHttpError(
      "Invalid sort value. Allowed values: newest, oldest, name_asc, name_desc.",
      400
    );
  }

  const accountTypeFilter = query.accountType
    ? String(query.accountType).trim().toUpperCase()
    : null;
  if (accountTypeFilter && !ALLOWED_ACCOUNT_TYPES.includes(accountTypeFilter)) {
    throw createHttpError(
      "Invalid accountType. Allowed values: INDIVIDUAL, ORGANIZATION.",
      400
    );
  }

  const statusFilter = query.status
    ? String(query.status).trim().toUpperCase()
    : null;
  if (statusFilter && !ALLOWED_STATUSES.includes(statusFilter)) {
    throw createHttpError(
      "Invalid status. Allowed values: ACTIVE, INACTIVE, SUSPENDED.",
      400
    );
  }

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate && endDate && startDate > endDate) {
    throw createHttpError("startDate cannot be after endDate.", 400);
  }

  const orgIdFilter = query.organizationId
    ? assertValidObjectId(query.organizationId, "organizationId")
    : null;

  const baseMatch = { deletedAt: null };

  if (query.search && String(query.search).trim()) {
    const safe = escapeRegex(String(query.search).trim());
    baseMatch.$or = [
      { name: { $regex: safe, $options: "i" } },
      { email: { $regex: safe, $options: "i" } },
    ];
  }

  if (startDate || endDate) {
    baseMatch.createdAt = {};
    if (startDate) baseMatch.createdAt.$gte = startDate;
    if (endDate) baseMatch.createdAt.$lte = endDate;
  }

  const pipeline = [
    { $match: baseMatch },
    {
      $lookup: {
        from: "memberships",
        let: { userId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$user", "$$userId"] },
              status: { $ne: "removed" },
            },
          },
          {
            $lookup: {
              from: "organizations",
              localField: "organization",
              foreignField: "_id",
              as: "orgDoc",
            },
          },
          { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
          {
            $lookup: {
              from: "roles",
              localField: "role",
              foreignField: "_id",
              as: "roleDoc",
            },
          },
          { $unwind: { path: "$roleDoc", preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              membershipId: "$_id",
              organizationId: "$organization",
              organizationName: { $ifNull: ["$orgDoc.name", ""] },
              role: { $ifNull: ["$roleDoc.name", "EMPLOYEE"] },
              status: "$status",
            },
          },
        ],
        as: "memberships",
      },
    },
    {
      $addFields: {
        computedStatus: {
          $ifNull: [
            "$status",
            { $cond: [{ $eq: ["$isActive", false] }, "INACTIVE", "ACTIVE"] },
          ],
        },
        computedAccountType: {
          $cond: [
            { $gt: [{ $size: "$memberships" }, 0] },
            "ORGANIZATION",
            "INDIVIDUAL",
          ],
        },
      },
    },
  ];

  const postMatch = {};
  if (statusFilter) {
    postMatch.computedStatus = statusFilter;
  }
  if (accountTypeFilter) {
    postMatch.computedAccountType = accountTypeFilter;
  }
  if (orgIdFilter) {
    postMatch["memberships.organizationId"] = orgIdFilter;
  }
  if (Object.keys(postMatch).length > 0) {
    pipeline.push({ $match: postMatch });
  }

  pipeline.push(
    { $sort: sortStage },
    {
      $facet: {
        data: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              _id: 0,
              id: "$_id",
              name: 1,
              email: 1,
              photo: { $ifNull: ["$photo", ""] },
              accountType: "$computedAccountType",
              status: "$computedStatus",
              memberships: 1,
              roles: {
                $setUnion: ["$memberships.role", []],
              },
              emailVerifiedAt: 1,
              lastLoginAt: 1,
              createdAt: 1,
            },
          },
        ],
        totalCount: [{ $count: "count" }],
      },
    }
  );

  const [result] = await User.aggregate(pipeline);
  const items = result?.data || [];
  const total = result?.totalCount?.[0]?.count || 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    users: items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * Retrieve detailed information for a single user without sensitive credentials.
 */
async function getUserById(userId) {
  const objectId = assertValidObjectId(userId, "userId");

  const [user, profile, memberships] = await Promise.all([
    User.findOne({ _id: objectId, deletedAt: null })
      .select("-passwordHash")
      .lean(),
    Profile.findOne({ user: objectId })
      .select("bio phoneNo location language updatedAt")
      .lean(),
    Membership.find({ user: objectId, status: { $ne: "removed" } })
      .populate("organization", "name slug status verificationStatus")
      .populate("role", "name")
      .populate("department", "name")
      .lean(),
  ]);

  if (!user) {
    throw createHttpError("User not found.", 404);
  }

  const formattedMemberships = memberships.map((m) => ({
    membershipId: m._id,
    organizationId: m.organization?._id || m.organization,
    organizationName: m.organization?.name || "",
    organizationSlug: m.organization?.slug || "",
    organizationStatus: m.organization?.status || null,
    role: m.role?.name || "EMPLOYEE",
    department: m.department?.name || null,
    jobTitle: m.jobTitle || "",
    status: m.status,
    joinedAt: m.joinedAt || m.createdAt,
  }));

  const protectedAdmin = isAdminEmail(user.email);
  const accountType = protectedAdmin
    ? "PLATFORM_ADMIN"
    : formattedMemberships.length > 0
      ? "ORGANIZATION"
      : "INDIVIDUAL";

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    photo: user.photo || "",
    accountType,
    status: resolveUserStatus(user),
    isActive: user.isActive !== false,
    isProtectedAdmin: protectedAdmin,
    profile: profile || null,
    memberships: formattedMemberships,
    roles: [...new Set(formattedMemberships.map((m) => m.role))],
    security: {
      emailVerified: Boolean(user.emailVerifiedAt),
      emailVerifiedAt: user.emailVerifiedAt || null,
      lastLoginAt: user.lastLoginAt || null,
      lastActiveAt: user.lastActiveAt || null,
    },
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Activate, deactivate, or suspend a user account with full audit logging.
 */
async function updateUserStatus({
  userId,
  status,
  reason,
  actor,
  ipAddress = "",
  userAgent = "",
  requestId = "",
}) {
  const objectId = assertValidObjectId(userId, "userId");
  const nextStatus = String(status || "").trim().toUpperCase();
  if (!ALLOWED_STATUSES.includes(nextStatus)) {
    throw createHttpError(
      "Invalid status. Allowed values: ACTIVE, INACTIVE, SUSPENDED.",
      400
    );
  }

  const cleanReason = String(reason || "").trim();
  if (!cleanReason) {
    throw createHttpError("A reason is required for changing user status.", 400);
  }
  if (cleanReason.length > 500) {
    throw createHttpError("Reason cannot exceed 500 characters.", 400);
  }

  const targetUser = await User.findOne({ _id: objectId, deletedAt: null })
    .select("_id name email isActive status")
    .lean();

  if (!targetUser) {
    throw createHttpError("User not found.", 404);
  }

  if (actor && String(actor._id || actor.id) === String(targetUser._id)) {
    throw createHttpError(
      "Forbidden: You cannot modify your own Super Admin account status.",
      403
    );
  }

  if (isAdminEmail(targetUser.email)) {
    throw createHttpError(
      "Forbidden: Protected Super Admin accounts cannot be modified.",
      403
    );
  }

  const currentStatus = resolveUserStatus(targetUser);
  if (currentStatus === nextStatus) {
    throw createHttpError(
      `Invalid status transition: user is already ${currentStatus}.`,
      400
    );
  }

  const nextIsActive = nextStatus === "ACTIVE";
  const updated = await User.findByIdAndUpdate(
    objectId,
    { $set: { status: nextStatus, isActive: nextIsActive } },
    { returnDocument: "after", projection: "-passwordHash" }
  ).lean();

  const actionName =
    nextStatus === "SUSPENDED"
      ? "USER_SUSPENDED"
      : currentStatus === "SUSPENDED" && nextStatus === "ACTIVE"
        ? "USER_REACTIVATED"
        : nextStatus === "ACTIVE"
          ? "USER_ACTIVATED"
          : "USER_DEACTIVATED";

  const auditPromises = [
    PlatformAuditLog.create({
      actor: actor._id || actor.id,
      action: actionName,
      resourceType: "User",
      resourceId: targetUser._id,
      description: `Changed user status from ${currentStatus} to ${nextStatus}`,
      changes: {
        from: currentStatus,
        to: nextStatus,
        reason: cleanReason,
      },
      ipAddress,
      userAgent,
      requestId,
      status: "SUCCESS",
    }),
  ];

  if (nextStatus === "SUSPENDED" || nextStatus === "INACTIVE") {
    auditPromises.push(
      SecurityEvent.create({
        user: targetUser._id,
        email: targetUser.email,
        eventType: "ACCOUNT_LOCKED",
        status: "SUCCESS",
        ipAddress,
        userAgent,
        failureReason: cleanReason,
        metadata: { previousStatus: currentStatus, newStatus: nextStatus },
      })
    );
  }

  await Promise.all(auditPromises);

  return {
    id: updated._id,
    name: updated.name,
    email: updated.email,
    previousStatus: currentStatus,
    status: nextStatus,
    isActive: nextIsActive,
    reason: cleanReason,
    updatedBy: actor._id || actor.id,
    updatedAt: updated.updatedAt,
  };
}

/**
 * Retrieve paginated user activity metadata from SecurityEvent and PlatformAuditLog.
 */
async function getUserActivity({ userId, query = {} }) {
  const objectId = assertValidObjectId(userId, "userId");
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });

  const typeFilter = query.type
    ? String(query.type).trim().toUpperCase()
    : null;
  if (typeFilter && !ALLOWED_ACTIVITY_TYPES.includes(typeFilter)) {
    throw createHttpError(
      `Invalid activity type. Allowed values: ${ALLOWED_ACTIVITY_TYPES.join(", ")}.`,
      400
    );
  }

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate && endDate && startDate > endDate) {
    throw createHttpError("startDate cannot be after endDate.", 400);
  }

  const user = await User.findOne({ _id: objectId, deletedAt: null })
    .select("_id email createdAt")
    .lean();
  if (!user) {
    throw createHttpError("User not found.", 404);
  }

  const dateCond = {};
  if (startDate) dateCond.$gte = startDate;
  if (endDate) dateCond.$lte = endDate;
  const hasDate = Object.keys(dateCond).length > 0;

  const securityQuery = {
    $or: [{ user: objectId }, { email: user.email }],
  };
  const auditQuery = {
    resourceType: "User",
    resourceId: objectId,
  };
  if (hasDate) {
    securityQuery.createdAt = dateCond;
    auditQuery.createdAt = dateCond;
  }

  const [securityEvents, auditLogs] = await Promise.all([
    SecurityEvent.find(securityQuery)
      .select("eventType status ipAddress failureReason createdAt")
      .sort({ createdAt: -1 })
      .lean(),
    PlatformAuditLog.find(auditQuery)
      .select("action description status changes actor createdAt")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const activities = [];

  const inDateRange = (date) => {
    if (!date) return false;
    const t = new Date(date).getTime();
    if (startDate && t < startDate.getTime()) return false;
    if (endDate && t > endDate.getTime()) return false;
    return true;
  };

  if (inDateRange(user.createdAt)) {
    activities.push({
      id: `reg-${user._id}`,
      type: "REGISTRATION",
      title: "Account registered",
      status: "SUCCESS",
      timestamp: user.createdAt,
    });
  }

  securityEvents.forEach((ev) => {
    activities.push({
      id: String(ev._id),
      type: ev.eventType,
      title: ev.eventType.replace(/_/g, " "),
      status: ev.status,
      reason: ev.failureReason || null,
      ipAddress: ev.ipAddress || null,
      timestamp: ev.createdAt,
    });
  });

  auditLogs.forEach((log) => {
    const isStatusChange =
      typeof log.action === "string" && log.action.startsWith("USER_");
    activities.push({
      id: String(log._id),
      type: isStatusChange ? "STATUS_CHANGE" : "ADMIN_ACTION",
      title: log.description || log.action,
      action: log.action,
      status: log.status,
      performedBy: log.actor,
      changes: log.changes || null,
      timestamp: log.createdAt,
    });
  });

  const filtered = typeFilter
    ? activities.filter((a) => a.type === typeFilter)
    : activities;

  filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const total = filtered.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const startIdx = (page - 1) * limit;
  const paged = filtered.slice(startIdx, startIdx + limit);

  return {
    activities: paged,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

module.exports = {
  listUsers,
  getUserById,
  updateUserStatus,
  getUserActivity,
  ALLOWED_STATUSES,
  ALLOWED_ACCOUNT_TYPES,
  ALLOWED_ACTIVITY_TYPES,
  escapeRegex,
  parsePositiveInt,
};


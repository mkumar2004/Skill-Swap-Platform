const mongoose = require("mongoose");
const {
  User,
  Membership,
  Department,
  Profile,
} = require("../model/auth");
const {
  PlatformAuditLog,
  SecurityEvent,
} = require("../model/Platform_Management");

const ALLOWED_USER_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"];
const ALLOWED_MEMBERSHIP_STATUSES = ["active", "pending", "suspended", "removed"];
const ALLOWED_EMP_SORTS = {
  newest: { joinedAt: -1, createdAt: -1 },
  oldest: { joinedAt: 1, createdAt: 1 },
  name_asc: { "userDoc.name": 1, joinedAt: -1 },
  name_desc: { "userDoc.name": -1, joinedAt: -1 },
};
const ALLOWED_DEPT_SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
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

function assertValidObjectId(id, label = "id") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(`Invalid ${label}.`, 400);
  }
  return new mongoose.Types.ObjectId(id);
}

function resolveUserStatus(user) {
  if (user?.status && ALLOWED_USER_STATUSES.includes(user.status)) {
    return user.status;
  }
  return user?.isActive === false ? "INACTIVE" : "ACTIVE";
}

/**
 * 1. List employees (non-OWNER organization memberships) with pagination,
 * search, filters, and sorting.
 */
async function listEmployees(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortKey = String(query.sort || "newest").trim();
  const sortStage = ALLOWED_EMP_SORTS[sortKey];
  if (!sortStage) {
    throw createHttpError(
      "Invalid sort value. Allowed values: newest, oldest, name_asc, name_desc.",
      400
    );
  }

  const orgIdFilter = query.organizationId
    ? assertValidObjectId(query.organizationId, "organizationId")
    : null;
  const deptIdFilter = query.departmentId
    ? assertValidObjectId(query.departmentId, "departmentId")
    : null;

  const membershipStatusFilter = query.membershipStatus
    ? String(query.membershipStatus).trim().toLowerCase()
    : null;
  if (
    membershipStatusFilter &&
    !ALLOWED_MEMBERSHIP_STATUSES.includes(membershipStatusFilter)
  ) {
    throw createHttpError(
      `Invalid membershipStatus. Allowed values: ${ALLOWED_MEMBERSHIP_STATUSES.join(", ")}.`,
      400
    );
  }

  const userStatusFilter = query.userStatus
    ? String(query.userStatus).trim().toUpperCase()
    : null;
  if (userStatusFilter && !ALLOWED_USER_STATUSES.includes(userStatusFilter)) {
    throw createHttpError(
      `Invalid userStatus. Allowed values: ${ALLOWED_USER_STATUSES.join(", ")}.`,
      400
    );
  }

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate && endDate && startDate > endDate) {
    throw createHttpError("startDate cannot be after endDate.", 400);
  }

  const match = {};
  if (orgIdFilter) match.organization = orgIdFilter;
  if (deptIdFilter) match.department = deptIdFilter;
  if (membershipStatusFilter) match.status = membershipStatusFilter;
  else match.status = { $ne: "removed" };

  if (startDate || endDate) {
    match.joinedAt = {};
    if (startDate) match.joinedAt.$gte = startDate;
    if (endDate) match.joinedAt.$lte = endDate;
  }

  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: "roles",
        localField: "role",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1 } }],
        as: "roleDoc",
      },
    },
    { $unwind: { path: "$roleDoc", preserveNullAndEmptyArrays: true } },
    // Exclude organization OWNERs from employee classification
    {
      $match: {
        $expr: {
          $ne: [{ $toUpper: { $ifNull: ["$roleDoc.name", ""] } }, "OWNER"],
        },
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        pipeline: [
          {
            $project: {
              name: 1,
              email: 1,
              photo: 1,
              isActive: 1,
              status: 1,
              deletedAt: 1,
            },
          },
        ],
        as: "userDoc",
      },
    },
    { $unwind: { path: "$userDoc", preserveNullAndEmptyArrays: false } },
    { $match: { "userDoc.deletedAt": null } },
    {
      $lookup: {
        from: "organizations",
        localField: "organization",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1 } }],
        as: "orgDoc",
      },
    },
    { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "departments",
        localField: "department",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1 } }],
        as: "deptDoc",
      },
    },
    { $unwind: { path: "$deptDoc", preserveNullAndEmptyArrays: true } },
    {
      $addFields: {
        userAccountStatus: {
          $ifNull: [
            "$userDoc.status",
            {
              $cond: [
                { $eq: ["$userDoc.isActive", false] },
                "INACTIVE",
                "ACTIVE",
              ],
            },
          ],
        },
      },
    },
  ];

  const postMatch = {};
  if (userStatusFilter) {
    postMatch.userAccountStatus = userStatusFilter;
  }
  if (query.role && String(query.role).trim()) {
    postMatch["roleDoc.name"] = {
      $regex: `^${escapeRegex(String(query.role).trim())}$`,
      $options: "i",
    };
  }
  if (query.search && String(query.search).trim()) {
    const safe = escapeRegex(String(query.search).trim());
    postMatch.$or = [
      { "userDoc.name": { $regex: safe, $options: "i" } },
      { "userDoc.email": { $regex: safe, $options: "i" } },
      { "orgDoc.name": { $regex: safe, $options: "i" } },
    ];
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
              employeeId: "$_id",
              userId: "$user",
              name: "$userDoc.name",
              email: "$userDoc.email",
              photo: { $ifNull: ["$userDoc.photo", ""] },
              organizationId: "$organization",
              organizationName: { $ifNull: ["$orgDoc.name", ""] },
              department: { $ifNull: ["$deptDoc.name", null] },
              role: { $ifNull: ["$roleDoc.name", "EMPLOYEE"] },
              membershipStatus: "$status",
              userAccountStatus: "$userAccountStatus",
              joinedAt: { $ifNull: ["$joinedAt", "$createdAt"] },
            },
          },
        ],
        totalCount: [{ $count: "count" }],
      },
    }
  );

  const [result] = await Membership.aggregate(pipeline);
  const employees = result?.data || [];
  const total = result?.totalCount?.[0]?.count || 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    employees,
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
 * 2. Detailed employee view (unique user + non-OWNER memberships & permissions).
 */
async function getEmployeeById(userId) {
  const objectId = assertValidObjectId(userId, "userId");

  const [user, profile, memberships] = await Promise.all([
    User.findOne({ _id: objectId, deletedAt: null })
      .select("-passwordHash")
      .lean(),
    Profile.findOne({ user: objectId })
      .select("bio phoneNo location language")
      .lean(),
    Membership.find({ user: objectId, status: { $ne: "removed" } })
      .populate("organization", "name slug status")
      .populate({
        path: "role",
        select: "name permissions",
        populate: { path: "permissions", select: "name" },
      })
      .populate("department", "name")
      .lean(),
  ]);

  if (!user) {
    throw createHttpError("Employee not found.", 404);
  }

  const employeeMemberships = memberships.filter(
    (m) => String(m.role?.name || "").toUpperCase() !== "OWNER"
  );

  if (employeeMemberships.length === 0) {
    throw createHttpError("Employee not found.", 404);
  }

  return {
    basicInfo: {
      userId: user._id,
      name: user.name,
      email: user.email,
      photo: user.photo || "",
      profile: profile || null,
      accountStatus: resolveUserStatus(user),
      registeredAt: user.createdAt,
    },
    organizations: employeeMemberships.map((m) => ({
      membershipId: m._id,
      organizationId: m.organization?._id || m.organization,
      organizationName: m.organization?.name || "",
      organizationSlug: m.organization?.slug || "",
      organizationStatus: m.organization?.status || null,
      membershipStatus: m.status,
      joinedAt: m.joinedAt || m.createdAt,
      role: m.role?.name || "EMPLOYEE",
      permissions: (m.role?.permissions || []).map((p) => p.name),
      department: m.department?.name || null,
      jobTitle: m.jobTitle || "",
    })),
    activitySummary: {
      lastLoginAt: user.lastLoginAt || null,
      lastActiveAt: user.lastActiveAt || null,
      emailVerifiedAt: user.emailVerifiedAt || null,
    },
  };
}

/**
 * 3. Organization-wise & platform-wide employee statistics.
 * Clearly distinguishes unique employee users vs total employee memberships.
 */
async function getEmployeeStatistics(query = {}) {
  const orgIdFilter = query.organizationId
    ? assertValidObjectId(query.organizationId, "organizationId")
    : null;
  const deptIdFilter = query.departmentId
    ? assertValidObjectId(query.departmentId, "departmentId")
    : null;
  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate && endDate && startDate > endDate) {
    throw createHttpError("startDate cannot be after endDate.", 400);
  }

  const baseMatch = { status: { $ne: "removed" } };
  if (orgIdFilter) baseMatch.organization = orgIdFilter;
  if (deptIdFilter) baseMatch.department = deptIdFilter;
  if (startDate || endDate) {
    baseMatch.joinedAt = {};
    if (startDate) baseMatch.joinedAt.$gte = startDate;
    if (endDate) baseMatch.joinedAt.$lte = endDate;
  }

  const basePipeline = [
    { $match: baseMatch },
    {
      $lookup: {
        from: "roles",
        localField: "role",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1 } }],
        as: "roleDoc",
      },
    },
    { $unwind: { path: "$roleDoc", preserveNullAndEmptyArrays: true } },
    {
      $match: {
        $expr: {
          $ne: [{ $toUpper: { $ifNull: ["$roleDoc.name", ""] } }, "OWNER"],
        },
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        pipeline: [{ $project: { isActive: 1, status: 1, deletedAt: 1 } }],
        as: "userDoc",
      },
    },
    { $unwind: { path: "$userDoc", preserveNullAndEmptyArrays: false } },
    { $match: { "userDoc.deletedAt": null } },
    {
      $addFields: {
        userAccountStatus: {
          $ifNull: [
            "$userDoc.status",
            {
              $cond: [
                { $eq: ["$userDoc.isActive", false] },
                "INACTIVE",
                "ACTIVE",
              ],
            },
          ],
        },
      },
    },
  ];

  const [facetResult] = await Membership.aggregate([
    ...basePipeline,
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalMemberships: { $sum: 1 },
              uniqueUsers: { $addToSet: "$user" },
              activeMemberships: {
                $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
              },
              pendingMemberships: {
                $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
              },
              suspendedUsers: {
                $addToSet: {
                  $cond: [
                    { $eq: ["$userAccountStatus", "SUSPENDED"] },
                    "$user",
                    "$$REMOVE",
                  ],
                },
              },
              activeUsers: {
                $addToSet: {
                  $cond: [
                    { $eq: ["$userAccountStatus", "ACTIVE"] },
                    "$user",
                    "$$REMOVE",
                  ],
                },
              },
              inactiveUsers: {
                $addToSet: {
                  $cond: [
                    { $eq: ["$userAccountStatus", "INACTIVE"] },
                    "$user",
                    "$$REMOVE",
                  ],
                },
              },
            },
          },
          {
            $project: {
              _id: 0,
              totalEmployeeMemberships: "$totalMemberships",
              uniqueEmployees: { $size: "$uniqueUsers" },
              activeEmployees: { $size: "$activeUsers" },
              inactiveEmployees: { $size: "$inactiveUsers" },
              suspendedAccounts: { $size: "$suspendedUsers" },
              activeMemberships: 1,
              pendingMemberships: 1,
            },
          },
        ],
        byOrganization: [
          {
            $group: {
              _id: "$organization",
              count: { $sum: 1 },
              uniqueUsers: { $addToSet: "$user" },
            },
          },
          {
            $lookup: {
              from: "organizations",
              localField: "_id",
              foreignField: "_id",
              pipeline: [{ $project: { name: 1 } }],
              as: "orgDoc",
            },
          },
          { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              organizationId: "$_id",
              organizationName: { $ifNull: ["$orgDoc.name", ""] },
              memberships: "$count",
              uniqueEmployees: { $size: "$uniqueUsers" },
            },
          },
          { $sort: { memberships: -1 } },
        ],
        byDepartment: [
          {
            $group: {
              _id: "$department",
              count: { $sum: 1 },
            },
          },
          {
            $lookup: {
              from: "departments",
              localField: "_id",
              foreignField: "_id",
              pipeline: [{ $project: { name: 1 } }],
              as: "deptDoc",
            },
          },
          { $unwind: { path: "$deptDoc", preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              departmentId: "$_id",
              departmentName: { $ifNull: ["$deptDoc.name", "Unassigned"] },
              count: 1,
            },
          },
          { $sort: { count: -1 } },
        ],
        byRole: [
          {
            $group: {
              _id: { $ifNull: ["$roleDoc.name", "EMPLOYEE"] },
              count: { $sum: 1 },
            },
          },
          { $project: { _id: 0, role: "$_id", count: 1 } },
          { $sort: { count: -1 } },
        ],
        growth: [
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: { $ifNull: ["$joinedAt", "$createdAt"] },
                },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, date: "$_id", count: 1 } },
        ],
      },
    },
  ]);

  const totals = facetResult?.totals?.[0] || {
    totalEmployeeMemberships: 0,
    uniqueEmployees: 0,
    activeEmployees: 0,
    inactiveEmployees: 0,
    suspendedAccounts: 0,
    activeMemberships: 0,
    pendingMemberships: 0,
  };

  return {
    ...totals,
    byOrganization: facetResult?.byOrganization || [],
    byDepartment: facetResult?.byDepartment || [],
    byRole: facetResult?.byRole || [],
    growth: facetResult?.growth || [],
  };
}

/**
 * 4. Department-wise employee summary.
 */
async function listDepartments(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortKey = String(query.sort || "newest").trim();
  const sortStage = ALLOWED_DEPT_SORTS[sortKey];
  if (!sortStage) {
    throw createHttpError(
      "Invalid sort value. Allowed values: newest, oldest, name_asc, name_desc.",
      400
    );
  }

  const orgIdFilter = query.organizationId
    ? assertValidObjectId(query.organizationId, "organizationId")
    : null;

  const match = {};
  if (orgIdFilter) match.organization = orgIdFilter;
  if (query.search && String(query.search).trim()) {
    match.name = {
      $regex: escapeRegex(String(query.search).trim()),
      $options: "i",
    };
  }

  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: "organizations",
        localField: "organization",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1 } }],
        as: "orgDoc",
      },
    },
    { $unwind: { path: "$orgDoc", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "memberships",
        let: { deptId: "$_id", orgId: "$organization" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$department", "$$deptId"] },
                  { $eq: ["$organization", "$$orgId"] },
                ],
              },
              status: { $ne: "removed" },
            },
          },
          {
            $lookup: {
              from: "roles",
              localField: "role",
              foreignField: "_id",
              pipeline: [{ $project: { name: 1 } }],
              as: "roleDoc",
            },
          },
          { $unwind: { path: "$roleDoc", preserveNullAndEmptyArrays: true } },
          {
            $match: {
              $expr: {
                $ne: [
                  { $toUpper: { $ifNull: ["$roleDoc.name", ""] } },
                  "OWNER",
                ],
              },
            },
          },
          { $project: { status: 1 } },
        ],
        as: "empMemberships",
      },
    },
    { $sort: sortStage },
    {
      $facet: {
        data: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              _id: 0,
              departmentId: "$_id",
              name: 1,
              organizationId: "$organization",
              organizationName: { $ifNull: ["$orgDoc.name", ""] },
              description: { $ifNull: ["$description", ""] },
              totalEmployees: { $size: "$empMemberships" },
              activeEmployees: {
                $size: {
                  $filter: {
                    input: "$empMemberships",
                    as: "m",
                    cond: { $eq: ["$$m.status", "active"] },
                  },
                },
              },
              createdAt: 1,
            },
          },
        ],
        totalCount: [{ $count: "count" }],
      },
    },
  ];

  const [result] = await Department.aggregate(pipeline);
  const departments = result?.data || [];
  const total = result?.totalCount?.[0]?.count || 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    departments,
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
 * 5. Read-only organization memberships for a specific employee.
 */
async function getEmployeeMemberships({ userId, query = {} }) {
  const objectId = assertValidObjectId(userId, "userId");
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });

  const exists = await User.exists({ _id: objectId, deletedAt: null });
  if (!exists) {
    throw createHttpError("Employee not found.", 404);
  }

  const [total, memberships] = await Promise.all([
    Membership.countDocuments({ user: objectId, status: { $ne: "removed" } }),
    Membership.find({ user: objectId, status: { $ne: "removed" } })
      .populate("organization", "name slug status")
      .populate("role", "name")
      .populate("department", "name")
      .populate("invitedBy", "name email")
      .sort({ joinedAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    memberships: memberships.map((m) => ({
      membershipId: m._id,
      organizationId: m.organization?._id || m.organization,
      organizationName: m.organization?.name || "",
      role: m.role?.name || "EMPLOYEE",
      department: m.department?.name || null,
      membershipStatus: m.status,
      joinedAt: m.joinedAt || m.createdAt,
      invitedBy: m.invitedBy
        ? { id: m.invitedBy._id, name: m.invitedBy.name, email: m.invitedBy.email }
        : null,
    })),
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
 * 6. Employee account & membership metadata activity (no private messages/emails).
 */
async function getEmployeeActivity({ userId, query = {} }) {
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
    throw createHttpError("Employee not found.", 404);
  }

  const dateCond = {};
  if (startDate) dateCond.$gte = startDate;
  if (endDate) dateCond.$lte = endDate;
  const hasDate = Object.keys(dateCond).length > 0;

  const securityQuery = { $or: [{ user: objectId }, { email: user.email }] };
  const auditQuery = { resourceType: "User", resourceId: objectId };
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

  return {
    activities: filtered.slice(startIdx, startIdx + limit),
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
  listEmployees,
  getEmployeeById,
  getEmployeeStatistics,
  listDepartments,
  getEmployeeMemberships,
  getEmployeeActivity,
};


const mongoose = require("mongoose");
const { User, Membership, Profile, Role } = require("../model/auth");
const Department = require("../model/auth/department.model");
const {
  PlatformAuditLog,
  SecurityEvent,
} = require("../model/Platform_Management");

const ALLOWED_USER_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"];
const ALLOWED_MEMBERSHIP_STATUSES = ["active", "pending", "suspended", "removed"];
const ALLOWED_SORTS = {
  newest: { joinedAt: -1, name: 1 },
  oldest: { joinedAt: 1, name: 1 },
  name_asc: { name: 1, joinedAt: -1 },
  name_desc: { name: -1, joinedAt: -1 },
};
const ALLOWED_DEPT_SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
  employees_desc: { totalEmployees: -1, name: 1 },
};
const ALLOWED_ACTIVITY_TYPES = [
  "REGISTRATION",
  "LOGIN",
  "LOGOUT",
  "FAILED_LOGIN",
  "PASSWORD_RESET",
  "ACCOUNT_LOCKED",
  "MEMBERSHIP_CHANGE",
  "ROLE_CHANGE",
  "DEPARTMENT_CHANGE",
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
  if (user?.status && ALLOWED_USER_STATUSES.includes(user.status)) {
    return user.status;
  }
  return user?.isActive === false ? "INACTIVE" : "ACTIVE";
}

/**
 * Returns ObjectIds of all "Owner" roles so they can be excluded from employee classification.
 */
async function getOwnerRoleIds() {
  const ownerRoles = await Role.find({ name: /^owner$/i })
    .select("_id")
    .lean();
  return ownerRoles.map((r) => r._id);
}

/**
 * List employees with pagination, search, filters, and sorting.
 * Groups by unique user so employees in multiple organizations are not duplicated.
 */
async function listEmployees(query = {}) {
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

  const ownerRoleIds = await getOwnerRoleIds();
  const membershipMatch = {};
  if (ownerRoleIds.length > 0) {
    membershipMatch.role = { $nin: ownerRoleIds };
  }

  if (query.organizationId) {
    membershipMatch.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  if (query.departmentId || query.department) {
    membershipMatch.department = assertValidObjectId(
      query.departmentId || query.department,
      "departmentId"
    );
  }
  if (query.roleId || query.role) {
    const roleId = assertValidObjectId(query.roleId || query.role, "roleId");
    if (ownerRoleIds.some((id) => id.equals(roleId))) {
      return {
        employees: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      };
    }
    membershipMatch.role = roleId;
  }
  if (query.membershipStatus) {
    const mStatus = String(query.membershipStatus).trim().toLowerCase();
    if (!ALLOWED_MEMBERSHIP_STATUSES.includes(mStatus)) {
      throw createHttpError(
        `Invalid membershipStatus. Allowed: ${ALLOWED_MEMBERSHIP_STATUSES.join(", ")}.`,
        400
      );
    }
    membershipMatch.status = mStatus;
  }

  const joinedFrom = parseDateParam(query.joinedFrom, "joinedFrom");
  const joinedTo = parseDateParam(query.joinedTo, "joinedTo");
  if (joinedFrom || joinedTo) {
    membershipMatch.joinedAt = {};
    if (joinedFrom) membershipMatch.joinedAt.$gte = joinedFrom;
    if (joinedTo) membershipMatch.joinedAt.$lte = joinedTo;
  }

  const postLookupMatch = {
    "userDoc._id": { $ne: null },
    "userDoc.deletedAt": null,
  };

  const accountStatus = query.accountStatus || query.status;
  if (accountStatus) {
    const normalizedStatus = String(accountStatus).trim().toUpperCase();
    if (!ALLOWED_USER_STATUSES.includes(normalizedStatus)) {
      throw createHttpError(
        `Invalid accountStatus. Allowed: ${ALLOWED_USER_STATUSES.join(", ")}.`,
        400
      );
    }
    postLookupMatch["userDoc.status"] = normalizedStatus;
  }

  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(escapeRegex(String(query.search).trim()), "i");
    postLookupMatch.$or = [
      { "userDoc.name": regex },
      { "userDoc.email": regex },
      { "orgDoc.name": regex },
    ];
  }

  const pipeline = [
    { $match: membershipMatch },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        as: "userDoc",
      },
    },
    { $unwind: { path: "$userDoc", preserveNullAndEmptyArrays: false } },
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
        from: "departments",
        localField: "department",
        foreignField: "_id",
        as: "deptDoc",
      },
    },
    { $unwind: { path: "$deptDoc", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "roles",
        localField: "role",
        foreignField: "_id",
        as: "roleDoc",
      },
    },
    { $unwind: { path: "$roleDoc", preserveNullAndEmptyArrays: true } },
    { $match: postLookupMatch },
    { $sort: { joinedAt: -1 } },
    {
      $group: {
        _id: "$userDoc._id",
        name: { $first: "$userDoc.name" },
        email: { $first: "$userDoc.email" },
        photo: { $first: "$userDoc.photo" },
        userStatus: { $first: "$userDoc.status" },
        isActive: { $first: "$userDoc.isActive" },
        joinedAt: { $max: "$joinedAt" },
        primaryMembership: {
          $first: {
            membershipId: "$_id",
            organizationId: "$orgDoc._id",
            organizationName: "$orgDoc.name",
            departmentId: "$deptDoc._id",
            departmentName: "$deptDoc.name",
            roleId: "$roleDoc._id",
            roleName: "$roleDoc.name",
            membershipStatus: "$status",
            joinedDate: "$joinedAt",
          },
        },
        memberships: {
          $push: {
            membershipId: "$_id",
            organizationId: "$orgDoc._id",
            organizationName: "$orgDoc.name",
            departmentId: "$deptDoc._id",
            departmentName: "$deptDoc.name",
            roleId: "$roleDoc._id",
            roleName: "$roleDoc.name",
            membershipStatus: "$status",
            joinedDate: "$joinedAt",
          },
        },
      },
    },
    { $sort: sortStage },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
      },
    },
  ];

  const [result] = await Membership.aggregate(pipeline);
  const total = result?.metadata?.[0]?.total || 0;
  const employees = (result?.items || []).map((item) => ({
    employeeId: item._id,
    userId: item._id,
    name: item.name,
    email: item.email,
    profilePhoto: item.photo || "",
    organizationId: item.primaryMembership?.organizationId || null,
    organizationName: item.primaryMembership?.organizationName || "",
    department: item.primaryMembership?.departmentName || null,
    assignedRole: item.primaryMembership?.roleName || null,
    membershipStatus: item.primaryMembership?.membershipStatus || null,
    userAccountStatus: resolveUserStatus({
      status: item.userStatus,
      isActive: item.isActive,
    }),
    joinedDate: item.primaryMembership?.joinedDate || item.joinedAt,
    organizationCount: item.memberships.length,
    memberships: item.memberships,
  }));

  return {
    employees,
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

/**
 * Get detailed employee information by userId.
 * Returns 404 if user does not exist or has no non-Owner memberships.
 */
async function getEmployeeDetails(userId) {
  const objectId = assertValidObjectId(userId, "userId");
  const ownerRoleIds = await getOwnerRoleIds();

  const user = await User.findOne({ _id: objectId, deletedAt: null })
    .select("-passwordHash")
    .lean();
  if (!user) {
    throw createHttpError("Employee not found.", 404);
  }

  const membershipFilter = { user: objectId };
  if (ownerRoleIds.length > 0) {
    membershipFilter.role = { $nin: ownerRoleIds };
  }

  const memberships = await Membership.find(membershipFilter)
    .populate("organization", "name slug logo email status verificationStatus")
    .populate({
      path: "role",
      select: "name description isSystemRole isActive permissions",
      populate: { path: "permissions", select: "key name module description" },
    })
    .populate("department", "name description isActive")
    .lean();

  if (!memberships.length) {
    throw createHttpError("Employee not found.", 404);
  }

  const orgIds = memberships
    .map((m) => m.organization?._id)
    .filter(Boolean);

  const [profile, ownerMemberships] = await Promise.all([
    Profile.findOne({ user: objectId }).lean(),
    ownerRoleIds.length > 0 && orgIds.length > 0
      ? Membership.find({
          organization: { $in: orgIds },
          role: { $in: ownerRoleIds },
          status: "active",
        })
          .populate("user", "name email")
          .lean()
      : Promise.resolve([]),
  ]);

  const ownerByOrg = new Map();
  for (const om of ownerMemberships) {
    if (om.organization && om.user) {
      ownerByOrg.set(String(om.organization), {
        userId: om.user._id,
        name: om.user.name,
        email: om.user.email,
      });
    }
  }

  const organizations = memberships.map((m) => {
    const orgIdStr = m.organization?._id ? String(m.organization._id) : null;
    return {
      membershipId: m._id,
      organizationId: m.organization?._id || null,
      organizationName: m.organization?.name || "",
      organizationStatus: m.organization?.status || null,
      owner: orgIdStr ? ownerByOrg.get(orgIdStr) || null : null,
      membershipStatus: m.status,
      joinedDate: m.joinedAt,
      jobTitle: m.jobTitle || "",
    };
  });

  const roles = memberships.map((m) => ({
    organizationId: m.organization?._id || null,
    organizationName: m.organization?.name || "",
    roleId: m.role?._id || null,
    roleName: m.role?.name || "",
    roleDescription: m.role?.description || "",
    permissionsSummary: (m.role?.permissions || []).map((p) => ({
      id: p._id,
      key: p.key,
      name: p.name,
      module: p.module,
    })),
    department: m.department
      ? {
          id: m.department._id,
          name: m.department.name,
          description: m.department.description || "",
        }
      : null,
  }));

  return {
    basicInfo: {
      userId: user._id,
      name: user.name,
      email: user.email,
      photo: user.photo || "",
      profile: profile
        ? {
            bio: profile.bio || "",
            phoneNo: profile.phoneNo || "",
            location: profile.location || {},
            language: profile.language || "en",
          }
        : null,
      accountStatus: resolveUserStatus(user),
      registrationDate: user.createdAt,
    },
    organizations,
    roles,
    activitySummary: {
      lastLoginAt: user.lastLoginAt || null,
      lastActiveAt: user.lastActiveAt || null,
      emailVerifiedAt: user.emailVerifiedAt || null,
      updatedAt: user.updatedAt,
    },
  };
}

/**
 * Organization-wise and platform-wide employee statistics.
 * Clearly distinguishes unique platform users from total organization memberships.
 */
async function getEmployeeStatistics(query = {}) {
  const ownerRoleIds = await getOwnerRoleIds();
  const match = {};
  if (ownerRoleIds.length > 0) {
    match.role = { $nin: ownerRoleIds };
  }
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  if (query.departmentId) {
    match.department = assertValidObjectId(query.departmentId, "departmentId");
  }

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate || endDate) {
    match.joinedAt = {};
    if (startDate) match.joinedAt.$gte = startDate;
    if (endDate) match.joinedAt.$lte = endDate;
  }

  const basePipeline = [
    { $match: match },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        as: "userDoc",
      },
    },
    { $unwind: { path: "$userDoc", preserveNullAndEmptyArrays: false } },
    { $match: { "userDoc.deletedAt": null } },
  ];

  const [
    uniqueStats,
    membershipStats,
    byOrganization,
    byDepartment,
    byRole,
    registrationsOverTime,
  ] = await Promise.all([
    Membership.aggregate([
      ...basePipeline,
      {
        $group: {
          _id: "$userDoc._id",
          status: { $first: "$userDoc.status" },
          isActive: { $first: "$userDoc.isActive" },
        },
      },
      {
        $group: {
          _id: null,
          totalEmployees: { $sum: 1 },
          activeEmployees: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ["$status", "ACTIVE"] },
                    {
                      $and: [
                        { $eq: ["$status", null] },
                        { $ne: ["$isActive", false] },
                      ],
                    },
                  ],
                },
                1,
                0,
              ],
            },
          },
          inactiveEmployees: {
            $sum: { $cond: [{ $eq: ["$status", "INACTIVE"] }, 1, 0] },
          },
          suspendedAccounts: {
            $sum: { $cond: [{ $eq: ["$status", "SUSPENDED"] }, 1, 0] },
          },
        },
      },
    ]),
    Membership.aggregate([
      ...basePipeline,
      {
        $group: {
          _id: null,
          totalMemberships: { $sum: 1 },
          pendingMemberships: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
        },
      },
    ]),
    Membership.aggregate([
      ...basePipeline,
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
        $group: {
          _id: "$organization",
          organizationName: { $first: "$orgDoc.name" },
          totalMemberships: { $sum: 1 },
          uniqueUsers: { $addToSet: "$user" },
        },
      },
      {
        $project: {
          _id: 0,
          organizationId: "$_id",
          organizationName: 1,
          totalMemberships: 1,
          uniqueEmployees: { $size: "$uniqueUsers" },
        },
      },
      { $sort: { uniqueEmployees: -1 } },
    ]),
    Membership.aggregate([
      ...basePipeline,
      { $match: { department: { $ne: null } } },
      {
        $lookup: {
          from: "departments",
          localField: "department",
          foreignField: "_id",
          as: "deptDoc",
        },
      },
      { $unwind: { path: "$deptDoc", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: "$department",
          departmentName: { $first: "$deptDoc.name" },
          totalMemberships: { $sum: 1 },
          uniqueUsers: { $addToSet: "$user" },
        },
      },
      {
        $project: {
          _id: 0,
          departmentId: "$_id",
          departmentName: 1,
          totalMemberships: 1,
          uniqueEmployees: { $size: "$uniqueUsers" },
        },
      },
      { $sort: { uniqueEmployees: -1 } },
    ]),
    Membership.aggregate([
      ...basePipeline,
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
        $group: {
          _id: "$role",
          roleName: { $first: "$roleDoc.name" },
          totalMemberships: { $sum: 1 },
          uniqueUsers: { $addToSet: "$user" },
        },
      },
      {
        $project: {
          _id: 0,
          roleId: "$_id",
          roleName: 1,
          totalMemberships: 1,
          uniqueEmployees: { $size: "$uniqueUsers" },
        },
      },
      { $sort: { uniqueEmployees: -1 } },
    ]),
    Membership.aggregate([
      ...basePipeline,
      {
        $group: {
          _id: {
            year: { $year: "$userDoc.createdAt" },
            month: { $month: "$userDoc.createdAt" },
          },
          uniqueUsers: { $addToSet: "$userDoc._id" },
        },
      },
      {
        $project: {
          _id: 0,
          period: {
            $concat: [
              { $toString: "$_id.year" },
              "-",
              {
                $cond: [
                  { $lt: ["$_id.month", 10] },
                  { $concat: ["0", { $toString: "$_id.month" }] },
                  { $toString: "$_id.month" },
                ],
              },
            ],
          },
          count: { $size: "$uniqueUsers" },
        },
      },
      { $sort: { period: 1 } },
    ]),
  ]);

  const u = uniqueStats[0] || {};
  const m = membershipStats[0] || {};

  return {
    uniquePlatformUsers: u.totalEmployees || 0,
    totalOrganizationMemberships: m.totalMemberships || 0,
    totalEmployees: u.totalEmployees || 0,
    activeEmployees: u.activeEmployees || 0,
    inactiveEmployees: u.inactiveEmployees || 0,
    suspendedAccounts: u.suspendedAccounts || 0,
    pendingMemberships: m.pendingMemberships || 0,
    byOrganization,
    byDepartment,
    byRole,
    registrationsOverTime,
  };
}

/**
 * Department-wise employee counts with pagination, organization filter, search, and sorting.
 */
async function getDepartmentEmployees(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortKey = String(query.sort || "newest").trim();
  const sortStage = ALLOWED_DEPT_SORTS[sortKey];
  if (!sortStage) {
    throw createHttpError(
      "Invalid sort value. Allowed: newest, oldest, name_asc, name_desc, employees_desc.",
      400
    );
  }

  const match = {};
  if (query.organizationId) {
    match.organization = assertValidObjectId(
      query.organizationId,
      "organizationId"
    );
  }
  if (query.search && String(query.search).trim()) {
    match.name = new RegExp(escapeRegex(String(query.search).trim()), "i");
  }

  const ownerRoleIds = await getOwnerRoleIds();
  const membershipRoleFilter =
    ownerRoleIds.length > 0 ? { $nin: ownerRoleIds } : { $exists: true };

  const pipeline = [
    { $match: match },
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
        from: "memberships",
        let: { deptId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$department", "$$deptId"] },
              role: membershipRoleFilter,
              status: { $ne: "removed" },
            },
          },
          {
            $lookup: {
              from: "users",
              localField: "user",
              foreignField: "_id",
              as: "u",
            },
          },
          { $unwind: { path: "$u", preserveNullAndEmptyArrays: false } },
          { $match: { "u.deletedAt": null } },
          {
            $project: {
              status: 1,
              userActive: {
                $or: [
                  { $eq: ["$u.status", "ACTIVE"] },
                  {
                    $and: [
                      { $eq: ["$u.status", null] },
                      { $ne: ["$u.isActive", false] },
                    ],
                  },
                ],
              },
            },
          },
        ],
        as: "members",
      },
    },
    {
      $project: {
        departmentId: "$_id",
        departmentName: "$name",
        organizationId: "$organization",
        organizationName: { $ifNull: ["$orgDoc.name", ""] },
        description: { $ifNull: ["$description", ""] },
        totalEmployees: { $size: "$members" },
        activeEmployees: {
          $size: {
            $filter: {
              input: "$members",
              as: "m",
              cond: {
                $and: [
                  { $eq: ["$$m.status", "active"] },
                  { $eq: ["$$m.userActive", true] },
                ],
              },
            },
          },
        },
        createdAt: 1,
      },
    },
    { $sort: sortStage },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
      },
    },
  ];

  const [result] = await Department.aggregate(pipeline);
  const total = result?.metadata?.[0]?.total || 0;

  return {
    departments: result?.items || [],
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

/**
 * Read-only list of organization memberships for a specific employee.
 */
async function getEmployeeMemberships(userId, query = {}) {
  const objectId = assertValidObjectId(userId, "userId");
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });

  const user = await User.findOne({ _id: objectId, deletedAt: null })
    .select("_id name email")
    .lean();
  if (!user) {
    throw createHttpError("Employee not found.", 404);
  }

  const ownerRoleIds = await getOwnerRoleIds();
  const filter = { user: objectId };
  if (ownerRoleIds.length > 0) {
    filter.role = { $nin: ownerRoleIds };
  }

  const [total, memberships] = await Promise.all([
    Membership.countDocuments(filter),
    Membership.find(filter)
      .populate("organization", "name slug status")
      .populate("role", "name description")
      .populate("department", "name description")
      .populate("invitedBy", "name email")
      .sort({ joinedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  if (total === 0) {
    throw createHttpError("Employee not found.", 404);
  }

  return {
    employee: {
      userId: user._id,
      name: user.name,
      email: user.email,
    },
    memberships: memberships.map((m) => ({
      membershipId: m._id,
      organizationId: m.organization?._id || null,
      organizationName: m.organization?.name || "",
      role: m.role ? { id: m.role._id, name: m.role.name } : null,
      department: m.department
        ? { id: m.department._id, name: m.department.name }
        : null,
      membershipStatus: m.status,
      joinedDate: m.joinedAt,
      invitedBy: m.invitedBy
        ? {
            userId: m.invitedBy._id,
            name: m.invitedBy.name,
            email: m.invitedBy.email,
          }
        : null,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Employee activity metadata from SecurityEvent, PlatformAuditLog, and registration.
 * Excludes private messages, email bodies, and meeting content.
 */
async function getEmployeeActivity(userId, query = {}) {
  const objectId = assertValidObjectId(userId, "userId");
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");

  const activityTypeFilter = query.activityType
    ? String(query.activityType).trim().toUpperCase()
    : null;
  if (
    activityTypeFilter &&
    !ALLOWED_ACTIVITY_TYPES.includes(activityTypeFilter)
  ) {
    throw createHttpError(
      `Invalid activityType. Allowed: ${ALLOWED_ACTIVITY_TYPES.join(", ")}.`,
      400
    );
  }

  const user = await User.findOne({ _id: objectId, deletedAt: null })
    .select("name email createdAt")
    .lean();
  if (!user) {
    throw createHttpError("Employee not found.", 404);
  }

  const dateFilter = {};
  if (startDate) dateFilter.$gte = startDate;
  if (endDate) dateFilter.$lte = endDate;

  const secQuery = { $or: [{ user: objectId }, { email: user.email }] };
  const auditQuery = {
    $or: [{ resourceId: objectId }, { actor: objectId }],
  };
  if (startDate || endDate) {
    secQuery.createdAt = dateFilter;
    auditQuery.createdAt = dateFilter;
  }

  const [securityEvents, auditLogs] = await Promise.all([
    SecurityEvent.find(secQuery).sort({ createdAt: -1 }).lean(),
    PlatformAuditLog.find(auditQuery)
      .populate("actor", "name email")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const timeline = [];

  if (
    (!startDate || user.createdAt >= startDate) &&
    (!endDate || user.createdAt <= endDate)
  ) {
    timeline.push({
      id: `reg_${user._id}`,
      activityType: "REGISTRATION",
      source: "USER",
      status: "SUCCESS",
      description: "Account registered",
      createdAt: user.createdAt,
    });
  }

  for (const ev of securityEvents) {
    timeline.push({
      id: ev._id,
      activityType: ev.eventType,
      source: "SECURITY_EVENT",
      status: ev.status,
      description: ev.failureReason || `${ev.eventType} (${ev.status})`,
      ipAddress: ev.ipAddress || "",
      userAgent: ev.userAgent || "",
      createdAt: ev.createdAt,
    });
  }

  for (const log of auditLogs) {
    let type = "ADMIN_ACTION";
    const actionUpper = String(log.action || "").toUpperCase();
    if (actionUpper.includes("STATUS")) type = "STATUS_CHANGE";
    else if (actionUpper.includes("ROLE")) type = "ROLE_CHANGE";
    else if (actionUpper.includes("DEPARTMENT")) type = "DEPARTMENT_CHANGE";
    else if (actionUpper.includes("MEMBERSHIP")) type = "MEMBERSHIP_CHANGE";

    timeline.push({
      id: log._id,
      activityType: type,
      source: "AUDIT_LOG",
      action: log.action,
      status: log.status,
      description: log.description || log.action,
      actor: log.actor
        ? { userId: log.actor._id, name: log.actor.name, email: log.actor.email }
        : null,
      createdAt: log.createdAt,
    });
  }

  const filtered = activityTypeFilter
    ? timeline.filter((item) => item.activityType === activityTypeFilter)
    : timeline;

  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = filtered.length;
  const start = (page - 1) * limit;
  const activities = filtered.slice(start, start + limit);

  return {
    activities,
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

module.exports = {
  listEmployees,
  getEmployeeDetails,
  getEmployeeStatistics,
  getDepartmentEmployees,
  getEmployeeMemberships,
  getEmployeeActivity,
};

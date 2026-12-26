const mongoose = require("mongoose");
const {
  Organization,
  Membership,
  Department,
  Role,
} = require("../model/auth");
const Lead = require("../model/core/Lead");
const Contact = require("../model/core/Contact");
const Account = require("../model/core/Account");
const Deal = require("../model/core/Deal");
const Task = require("../model/core/Task");
const Meeting = require("../model/core/Meeting");
const Subscription = require("../model/SaaS_Management/Subscription");
const Usage = require("../model/SaaS_Management/Usage");
const AuditLog = require("../model/SaaS_Management/AuditLog");
const {
  OrganizationVerification,
  PlatformAuditLog,
} = require("../model/Platform_Management");

const ALLOWED_ORG_STATUSES = ["active", "suspended", "pending"];
const ALLOWED_VERIFICATION_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
];
const ALLOWED_ORG_SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1, createdAt: -1 },
  name_desc: { name: -1, createdAt: -1 },
};
const ALLOWED_MEMBER_STATUSES = ["active", "pending", "suspended", "removed"];
const ALLOWED_ACTIVITY_TYPES = [
  "REGISTRATION",
  "VERIFICATION",
  "MEMBERSHIP",
  "STATUS_CHANGE",
  "SUBSCRIPTION",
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

function assertValidObjectId(id, label = "organizationId") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(`Invalid ${label}.`, 400);
  }
  return new mongoose.Types.ObjectId(id);
}

function normalizeOrgStatusInput(raw) {
  const upper = String(raw || "").trim().toUpperCase();
  if (upper === "ACTIVE") return "active";
  if (upper === "SUSPENDED") return "suspended";
  if (upper === "PENDING") return "pending";
  return "";
}

/**
 * 1. List organizations with pagination, search, filters, and sorting.
 * Prevents duplicate rows when joining memberships.
 */
async function listOrganizations(query = {}) {
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });
  const sortKey = String(query.sort || "newest").trim();
  const sortStage = ALLOWED_ORG_SORTS[sortKey];
  if (!sortStage) {
    throw createHttpError(
      "Invalid sort value. Allowed values: newest, oldest, name_asc, name_desc.",
      400
    );
  }

  const statusFilter = query.status
    ? normalizeOrgStatusInput(query.status)
    : null;
  if (query.status && !ALLOWED_ORG_STATUSES.includes(statusFilter)) {
    throw createHttpError(
      "Invalid status. Allowed values: ACTIVE, SUSPENDED, PENDING.",
      400
    );
  }

  const verificationFilter = query.verificationStatus
    ? String(query.verificationStatus).trim().toUpperCase()
    : null;
  if (
    verificationFilter &&
    !ALLOWED_VERIFICATION_STATUSES.includes(verificationFilter)
  ) {
    throw createHttpError(
      "Invalid verificationStatus. Allowed values: PENDING, UNDER_REVIEW, VERIFIED, REJECTED.",
      400
    );
  }

  const planFilter = query.plan ? String(query.plan).trim().toLowerCase() : null;
  const industryFilter = query.industry ? String(query.industry).trim() : null;

  const startDate = parseDateParam(query.startDate, "startDate");
  const endDate = parseDateParam(query.endDate, "endDate");
  if (startDate && endDate && startDate > endDate) {
    throw createHttpError("startDate cannot be after endDate.", 400);
  }

  const baseMatch = {};
  if (statusFilter) baseMatch.status = statusFilter;
  if (verificationFilter) baseMatch.verificationStatus = verificationFilter;
  if (industryFilter) {
    baseMatch.industry = { $regex: escapeRegex(industryFilter), $options: "i" };
  }
  if (startDate || endDate) {
    baseMatch.createdAt = {};
    if (startDate) baseMatch.createdAt.$gte = startDate;
    if (endDate) baseMatch.createdAt.$lte = endDate;
  }

  const pipeline = [
    { $match: baseMatch },
    // Membership counts & owner lookup without row duplication
    {
      $lookup: {
        from: "memberships",
        let: { orgId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$organization", "$$orgId"] },
              status: { $ne: "removed" },
            },
          },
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
              user: 1,
              status: 1,
              roleName: { $ifNull: ["$roleDoc.name", ""] },
            },
          },
        ],
        as: "memberList",
      },
    },
    {
      $addFields: {
        totalMembers: { $size: "$memberList" },
        activeMembers: {
          $size: {
            $filter: {
              input: "$memberList",
              as: "m",
              cond: { $eq: ["$$m.status", "active"] },
            },
          },
        },
        ownerMembership: {
          $first: {
            $filter: {
              input: "$memberList",
              as: "m",
              cond: {
                $in: [{ $toUpper: "$$m.roleName" }, ["OWNER"]],
              },
            },
          },
        },
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "ownerMembership.user",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1, email: 1, photo: 1 } }],
        as: "ownerDocs",
      },
    },
    {
      $addFields: {
        owner: { $first: "$ownerDocs" },
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        let: { orgId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$organization", "$$orgId"] } } },
          {
            $lookup: {
              from: "plans",
              localField: "plan",
              foreignField: "_id",
              as: "planDoc",
            },
          },
          { $unwind: { path: "$planDoc", preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              status: 1,
              plan: { $ifNull: ["$planDoc.name", null] },
              billingInterval: 1,
            },
          },
        ],
        as: "subscriptionDocs",
      },
    },
    {
      $addFields: {
        subscription: { $first: "$subscriptionDocs" },
      },
    },
  ];

  const postMatch = {};
  if (query.search && String(query.search).trim()) {
    const safe = escapeRegex(String(query.search).trim());
    postMatch.$or = [
      { name: { $regex: safe, $options: "i" } },
      { email: { $regex: safe, $options: "i" } },
      { slug: { $regex: safe, $options: "i" } },
      { "owner.name": { $regex: safe, $options: "i" } },
      { "owner.email": { $regex: safe, $options: "i" } },
    ];
  }
  if (planFilter) {
    postMatch["subscription.plan"] = planFilter;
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
              slug: 1,
              email: 1,
              industry: { $ifNull: ["$industry", ""] },
              status: 1,
              verificationStatus: {
                $ifNull: ["$verificationStatus", "PENDING"],
              },
              owner: {
                $cond: [
                  { $ifNull: ["$owner._id", false] },
                  {
                    id: "$owner._id",
                    name: "$owner.name",
                    email: "$owner.email",
                  },
                  null,
                ],
              },
              totalMembers: 1,
              activeMembers: 1,
              subscription: { $ifNull: ["$subscription", null] },
              createdAt: 1,
            },
          },
        ],
        totalCount: [{ $count: "count" }],
      },
    }
  );

  const [result] = await Organization.aggregate(pipeline);
  const organizations = result?.data || [];
  const total = result?.totalCount?.[0]?.count || 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    organizations,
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
 * 2. Detailed organization view with ownership, memberships, subscription,
 * verification summary, and aggregated CRM counts (no private record content).
 */
async function getOrganizationById(organizationId) {
  const orgId = assertValidObjectId(organizationId, "organizationId");

  const organization = await Organization.findById(orgId)
    .populate("verifiedBy", "name email")
    .lean();
  if (!organization) {
    throw createHttpError("Organization not found.", 404);
  }

  const [
    memberships,
    departmentCount,
    subscription,
    latestUsage,
    latestVerification,
    leadsCount,
    contactsCount,
    accountsCount,
    dealsCount,
    tasksCount,
    meetingsCount,
  ] = await Promise.all([
    Membership.find({ organization: orgId, status: { $ne: "removed" } })
      .populate("user", "name email photo isActive status")
      .populate("role", "name")
      .lean(),
    Department.countDocuments({ organization: orgId }),
    Subscription.findOne({ organization: orgId })
      .populate("plan", "name description price billingInterval limits features")
      .select("-providerCustomerId -providerSubscriptionId")
      .lean(),
    Usage.findOne({ organization: orgId })
      .sort({ periodStart: -1 })
      .select("periodStart periodEnd metrics")
      .lean(),
    OrganizationVerification.findOne({ organization: orgId })
      .sort({ submittedAt: -1 })
      .populate("reviewedBy", "name email")
      .select("status submittedAt reviewedAt reviewedBy rejectionReason reviewNotes")
      .lean(),
    Lead.countDocuments({ organization: orgId }),
    Contact.countDocuments({ organization: orgId }),
    Account.countDocuments({ organization: orgId }),
    Deal.countDocuments({ organization: orgId }),
    Task.countDocuments({ organization: orgId }),
    Meeting.countDocuments({ organization: orgId }),
  ]);

  const roleDistribution = {};
  let activeMembers = 0;
  let inactiveMembers = 0;
  let ownerMembership = null;

  memberships.forEach((m) => {
    if (m.status === "active") activeMembers += 1;
    else inactiveMembers += 1;

    const roleName = m.role?.name || "EMPLOYEE";
    roleDistribution[roleName] = (roleDistribution[roleName] || 0) + 1;

    if (!ownerMembership && String(roleName).toUpperCase() === "OWNER") {
      ownerMembership = m;
    }
  });

  const owner = ownerMembership?.user
    ? {
        id: ownerMembership.user._id,
        name: ownerMembership.user.name,
        email: ownerMembership.user.email,
        photo: ownerMembership.user.photo || "",
        status:
          ownerMembership.user.status ||
          (ownerMembership.user.isActive === false ? "INACTIVE" : "ACTIVE"),
      }
    : null;

  return {
    basicInfo: {
      id: organization._id,
      name: organization.name,
      slug: organization.slug,
      email: organization.email,
      logo: organization.logo || "",
      description: organization.description || "",
      website: organization.website || "",
      industry: organization.industry || "",
      companySize: organization.companySize || "",
      phoneNo: organization.phoneNo || "",
      address: organization.address || {},
      timezone: organization.timezone || "",
      status: organization.status,
      createdAt: organization.createdAt,
      updatedAt: organization.updatedAt,
    },
    owner,
    membershipSummary: {
      totalMembers: memberships.length,
      activeMembers,
      inactiveMembers,
      departmentCount,
      roleDistribution,
    },
    subscriptionSummary: subscription
      ? {
          plan: subscription.plan?.name || null,
          status: subscription.status,
          billingInterval: subscription.billingInterval,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
          trialEndsAt: subscription.trialEndsAt || null,
          cancelAtPeriodEnd: Boolean(subscription.cancelAtPeriodEnd),
          limits: subscription.plan?.limits || null,
          usage: latestUsage ? latestUsage.metrics : null,
        }
      : null,
    verification: {
      status: organization.verificationStatus || "PENDING",
      submittedAt: latestVerification?.submittedAt || null,
      reviewStatus: latestVerification?.status || organization.verificationStatus || "PENDING",
      reviewedAt: latestVerification?.reviewedAt || organization.verifiedAt || null,
      reviewer: latestVerification?.reviewedBy
        ? {
            id: latestVerification.reviewedBy._id,
            name: latestVerification.reviewedBy.name,
            email: latestVerification.reviewedBy.email,
          }
        : organization.verifiedBy
          ? {
              id: organization.verifiedBy._id,
              name: organization.verifiedBy.name,
              email: organization.verifiedBy.email,
            }
          : null,
      rejectionReason:
        latestVerification?.rejectionReason || organization.rejectionReason || "",
    },
    crmStats: {
      totalLeads: leadsCount,
      totalContacts: contactsCount,
      totalAccounts: accountsCount,
      totalDeals: dealsCount,
      totalTasks: tasksCount,
      totalMeetings: meetingsCount,
    },
  };
}

/**
 * 3. Activate, suspend, or reactivate an organization with audit logging.
 * Organization suspension is enforced automatically by requireOrganization middleware.
 */
async function updateOrganizationStatus({
  organizationId,
  status,
  reason,
  actor,
  ipAddress = "",
  userAgent = "",
  requestId = "",
}) {
  const orgId = assertValidObjectId(organizationId, "organizationId");
  const nextStatus = normalizeOrgStatusInput(status);
  if (!nextStatus || !ALLOWED_ORG_STATUSES.includes(nextStatus)) {
    throw createHttpError(
      "Invalid status. Allowed values: ACTIVE, SUSPENDED, PENDING.",
      400
    );
  }

  const cleanReason = String(reason || "").trim();
  if (!cleanReason) {
    throw createHttpError(
      "A reason is required for changing organization status.",
      400
    );
  }
  if (cleanReason.length > 500) {
    throw createHttpError("Reason cannot exceed 500 characters.", 400);
  }

  const org = await Organization.findById(orgId).select("_id name status").lean();
  if (!org) {
    throw createHttpError("Organization not found.", 404);
  }

  if (org.status === nextStatus) {
    throw createHttpError(
      `Invalid status transition: organization is already ${nextStatus}.`,
      400
    );
  }

  const updated = await Organization.findByIdAndUpdate(
    orgId,
    { $set: { status: nextStatus } },
    { returnDocument: "after" }
  )
    .select("_id name slug status updatedAt")
    .lean();

  const actionName =
    nextStatus === "suspended"
      ? "ORGANIZATION_SUSPENDED"
      : org.status === "suspended" && nextStatus === "active"
        ? "ORGANIZATION_REACTIVATED"
        : nextStatus === "active"
          ? "ORGANIZATION_ACTIVATED"
          : "ORGANIZATION_STATUS_UPDATED";

  const actorId = actor?._id || actor?.id || null;
  if (!actorId) {
    throw createHttpError(
      "Authenticated Super Admin account has no database User ID; cannot record audit log actor.",
      403
    );
  }

  await PlatformAuditLog.create({
    actor: actorId,
    action: actionName,
    resourceType: "Organization",
    resourceId: org._id,
    description: `Changed organization status from ${org.status} to ${nextStatus}`,
    changes: {
      from: org.status,
      to: nextStatus,
      reason: cleanReason,
    },
    ipAddress,
    userAgent,
    requestId,
    status: "SUCCESS",
  });

  return {
    id: updated._id,
    name: updated.name,
    slug: updated.slug,
    previousStatus: org.status,
    status: updated.status,
    reason: cleanReason,
    updatedBy: actor._id || actor.id,
    updatedAt: updated.updatedAt,
  };
}

/**
 * 4. View organization verification submission & history.
 */
async function getOrganizationVerification(organizationId) {
  const orgId = assertValidObjectId(organizationId, "organizationId");
  const org = await Organization.findById(orgId)
    .select("_id name verificationStatus verifiedAt verifiedBy rejectionReason")
    .populate("verifiedBy", "name email")
    .lean();

  if (!org) {
    throw createHttpError("Organization not found.", 404);
  }

  const history = await OrganizationVerification.find({ organization: orgId })
    .sort({ submittedAt: -1 })
    .populate("submittedBy", "name email")
    .populate("reviewedBy", "name email")
    .lean();

  return {
    organizationId: org._id,
    organizationName: org.name,
    verificationStatus: org.verificationStatus || "PENDING",
    verifiedAt: org.verifiedAt || null,
    verifiedBy: org.verifiedBy
      ? {
          id: org.verifiedBy._id,
          name: org.verifiedBy.name,
          email: org.verifiedBy.email,
        }
      : null,
    rejectionReason: org.rejectionReason || "",
    submissions: history.map((h) => ({
      id: h._id,
      status: h.status,
      submittedAt: h.submittedAt,
      submittedBy: h.submittedBy
        ? { id: h.submittedBy._id, name: h.submittedBy.name, email: h.submittedBy.email }
        : null,
      documents: (h.documents || []).map((d) => ({
        fileName: d.fileName,
        mimeType: d.mimeType,
        uploadedAt: d.uploadedAt,
      })),
      reviewedAt: h.reviewedAt || null,
      reviewedBy: h.reviewedBy
        ? { id: h.reviewedBy._id, name: h.reviewedBy.name, email: h.reviewedBy.email }
        : null,
      rejectionReason: h.rejectionReason || "",
      reviewNotes: h.reviewNotes || "",
    })),
  };
}

/**
 * 5. Review (approve/reject/under_review) organization verification.
 */
async function reviewOrganizationVerification({
  organizationId,
  status,
  rejectionReason = "",
  reviewNotes = "",
  actor,
  ipAddress = "",
  userAgent = "",
  requestId = "",
}) {
  const orgId = assertValidObjectId(organizationId, "organizationId");
  const nextStatus = String(status || "").trim().toUpperCase();
  if (!["UNDER_REVIEW", "VERIFIED", "REJECTED"].includes(nextStatus)) {
    throw createHttpError(
      "Invalid verification status. Allowed values: UNDER_REVIEW, VERIFIED, REJECTED.",
      400
    );
  }

  const cleanRejection = String(rejectionReason || "").trim();
  const cleanNotes = String(reviewNotes || "").trim();
  if (nextStatus === "REJECTED" && !cleanRejection) {
    throw createHttpError(
      "rejectionReason is required when rejecting verification.",
      400
    );
  }

  const org = await Organization.findById(orgId)
    .select("_id name verificationStatus")
    .lean();
  if (!org) {
    throw createHttpError("Organization not found.", 404);
  }

  const now = new Date();
  const actorId = actor?._id || actor?.id || null;
  if (!actorId) {
    throw createHttpError(
      "Authenticated Super Admin account has no database User ID; cannot record audit log actor.",
      403
    );
  }

  const orgUpdate = {
    verificationStatus: nextStatus,
    verifiedBy: actorId,
    verifiedAt: nextStatus === "VERIFIED" ? now : null,
    rejectionReason: nextStatus === "REJECTED" ? cleanRejection : "",
  };

  await Organization.findByIdAndUpdate(orgId, { $set: orgUpdate });

  const latestSubmission = await OrganizationVerification.findOne({
    organization: orgId,
  }).sort({ submittedAt: -1 });

  if (latestSubmission) {
    latestSubmission.status = nextStatus;
    latestSubmission.reviewedBy = actorId;
    latestSubmission.reviewedAt = now;
    latestSubmission.rejectionReason =
      nextStatus === "REJECTED" ? cleanRejection : "";
    if (cleanNotes) latestSubmission.reviewNotes = cleanNotes;
    await latestSubmission.save();
  }

  await PlatformAuditLog.create({
    actor: actorId,
    action: `ORGANIZATION_VERIFICATION_${nextStatus}`,
    resourceType: "Organization",
    resourceId: org._id,
    description: `Verification status changed from ${org.verificationStatus || "PENDING"} to ${nextStatus}`,
    changes: {
      from: org.verificationStatus || "PENDING",
      to: nextStatus,
      rejectionReason: nextStatus === "REJECTED" ? cleanRejection : null,
      reviewNotes: cleanNotes || null,
    },
    ipAddress,
    userAgent,
    requestId,
    status: "SUCCESS",
  });

  return {
    organizationId: org._id,
    previousStatus: org.verificationStatus || "PENDING",
    verificationStatus: nextStatus,
    reviewedBy: actorId,
    reviewedAt: now,
    rejectionReason: nextStatus === "REJECTED" ? cleanRejection : "",
    reviewNotes: cleanNotes,
  };
}

/**
 * 6. List organization members with pagination, search, and filters.
 */
async function listOrganizationMembers({ organizationId, query = {} }) {
  const orgId = assertValidObjectId(organizationId, "organizationId");
  const page = parsePositiveInt(query.page, 1, { min: 1, max: 100000 });
  const limit = parsePositiveInt(query.limit, 20, { min: 1, max: 100 });

  const statusFilter = query.status
    ? String(query.status).trim().toLowerCase()
    : null;
  if (statusFilter && !ALLOWED_MEMBER_STATUSES.includes(statusFilter)) {
    throw createHttpError(
      `Invalid status. Allowed values: ${ALLOWED_MEMBER_STATUSES.join(", ")}.`,
      400
    );
  }

  const departmentFilter = query.departmentId
    ? assertValidObjectId(query.departmentId, "departmentId")
    : null;

  const sortOrder = query.sort === "oldest" ? 1 : -1;

  const orgExists = await Organization.exists({ _id: orgId });
  if (!orgExists) {
    throw createHttpError("Organization not found.", 404);
  }

  const match = { organization: orgId };
  if (statusFilter) match.status = statusFilter;
  else match.status = { $ne: "removed" };
  if (departmentFilter) match.department = departmentFilter;

  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1, email: 1, photo: 1 } }],
        as: "userDoc",
      },
    },
    { $unwind: { path: "$userDoc", preserveNullAndEmptyArrays: true } },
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
      $lookup: {
        from: "departments",
        localField: "department",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1 } }],
        as: "deptDoc",
      },
    },
    { $unwind: { path: "$deptDoc", preserveNullAndEmptyArrays: true } },
  ];

  const postMatch = {};
  if (query.search && String(query.search).trim()) {
    const safe = escapeRegex(String(query.search).trim());
    postMatch.$or = [
      { "userDoc.name": { $regex: safe, $options: "i" } },
      { "userDoc.email": { $regex: safe, $options: "i" } },
    ];
  }
  if (query.role && String(query.role).trim()) {
    postMatch["roleDoc.name"] = {
      $regex: `^${escapeRegex(String(query.role).trim())}$`,
      $options: "i",
    };
  }
  if (Object.keys(postMatch).length > 0) {
    pipeline.push({ $match: postMatch });
  }

  pipeline.push(
    { $sort: { joinedAt: sortOrder, createdAt: sortOrder } },
    {
      $facet: {
        data: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              _id: 0,
              userId: "$user",
              name: { $ifNull: ["$userDoc.name", ""] },
              email: { $ifNull: ["$userDoc.email", ""] },
              photo: { $ifNull: ["$userDoc.photo", ""] },
              role: { $ifNull: ["$roleDoc.name", "EMPLOYEE"] },
              department: { $ifNull: ["$deptDoc.name", null] },
              status: "$status",
              joinedAt: { $ifNull: ["$joinedAt", "$createdAt"] },
            },
          },
        ],
        totalCount: [{ $count: "count" }],
      },
    }
  );

  const [result] = await Membership.aggregate(pipeline);
  const members = result?.data || [];
  const total = result?.totalCount?.[0]?.count || 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    members,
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
 * 7. Organization subscription and usage summary (no payment secrets).
 */
async function getOrganizationSubscription(organizationId) {
  const orgId = assertValidObjectId(organizationId, "organizationId");
  const orgExists = await Organization.exists({ _id: orgId });
  if (!orgExists) {
    throw createHttpError("Organization not found.", 404);
  }

  const [subscription, usage] = await Promise.all([
    Subscription.findOne({ organization: orgId })
      .populate("plan", "name description price billingInterval limits features")
      .select("-providerCustomerId -providerSubscriptionId")
      .lean(),
    Usage.findOne({ organization: orgId })
      .sort({ periodStart: -1 })
      .select("periodStart periodEnd metrics")
      .lean(),
  ]);

  if (!subscription) {
    return {
      hasSubscription: false,
      plan: null,
      status: null,
      usage: usage ? usage.metrics : null,
    };
  }

  return {
    hasSubscription: true,
    plan: subscription.plan
      ? {
          id: subscription.plan._id,
          name: subscription.plan.name,
          description: subscription.plan.description,
          price: subscription.plan.price,
          limits: subscription.plan.limits,
          features: subscription.plan.features,
        }
      : null,
    status: subscription.status,
    billingInterval: subscription.billingInterval,
    currentPeriodStart: subscription.currentPeriodStart,
    currentPeriodEnd: subscription.currentPeriodEnd,
    trialEndsAt: subscription.trialEndsAt || null,
    cancelAtPeriodEnd: Boolean(subscription.cancelAtPeriodEnd),
    cancelledAt: subscription.cancelledAt || null,
    usage: usage
      ? {
          periodStart: usage.periodStart,
          periodEnd: usage.periodEnd,
          metrics: usage.metrics,
        }
      : null,
  };
}

/**
 * 8. Organization platform-level activity metadata.
 */
async function getOrganizationActivity({ organizationId, query = {} }) {
  const orgId = assertValidObjectId(organizationId, "organizationId");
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

  const org = await Organization.findById(orgId)
    .select("_id name createdAt")
    .lean();
  if (!org) {
    throw createHttpError("Organization not found.", 404);
  }

  const dateCond = {};
  if (startDate) dateCond.$gte = startDate;
  if (endDate) dateCond.$lte = endDate;
  const hasDate = Object.keys(dateCond).length > 0;

  const platformQuery = { resourceType: "Organization", resourceId: orgId };
  const orgAuditQuery = { organization: orgId };
  if (hasDate) {
    platformQuery.createdAt = dateCond;
    orgAuditQuery.createdAt = dateCond;
  }

  const [platformLogs, orgAuditLogs] = await Promise.all([
    PlatformAuditLog.find(platformQuery)
      .select("action description status changes actor createdAt")
      .sort({ createdAt: -1 })
      .lean(),
    AuditLog.find(orgAuditQuery)
      .select("action resourceType actor createdAt")
      .sort({ createdAt: -1 })
      .limit(100)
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

  if (inDateRange(org.createdAt)) {
    activities.push({
      id: `org-reg-${org._id}`,
      type: "REGISTRATION",
      title: `Organization registered: ${org.name}`,
      status: "SUCCESS",
      timestamp: org.createdAt,
    });
  }

  platformLogs.forEach((log) => {
    let type = "ADMIN_ACTION";
    if (log.action.startsWith("ORGANIZATION_VERIFICATION")) type = "VERIFICATION";
    else if (
      log.action.includes("SUSPENDED") ||
      log.action.includes("ACTIVATED") ||
      log.action.includes("STATUS")
    ) {
      type = "STATUS_CHANGE";
    }
    activities.push({
      id: String(log._id),
      type,
      title: log.description || log.action,
      action: log.action,
      status: log.status,
      performedBy: log.actor,
      changes: log.changes || null,
      timestamp: log.createdAt,
    });
  });

  orgAuditLogs.forEach((log) => {
    let type = "ADMIN_ACTION";
    if (log.resourceType === "Subscription") type = "SUBSCRIPTION";
    else if (log.resourceType === "User") type = "MEMBERSHIP";
    activities.push({
      id: String(log._id),
      type,
      title: `${log.action} (${log.resourceType})`,
      action: log.action,
      status: "SUCCESS",
      performedBy: log.actor || null,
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
  listOrganizations,
  getOrganizationById,
  updateOrganizationStatus,
  getOrganizationVerification,
  reviewOrganizationVerification,
  listOrganizationMembers,
  getOrganizationSubscription,
  getOrganizationActivity,
  normalizeOrgStatusInput,
  escapeRegex,
  parsePositiveInt,
};


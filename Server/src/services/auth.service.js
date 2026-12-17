const crypto = require("crypto");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {
  User,
  Organization,
  Membership,
  Profile,
  Department,
  Role,
  Invitation,
} = require("../model/auth");
const { createDefaultRolesForOrganization } = require("./role.service");

/**
 * Generate JWT for authenticated user with role & portal claims.
 */
function generateAuthToken(user, claims = {}) {
  const payload = {
    userId: user._id || user.id,
    ...(claims.accountType ? { accountType: claims.accountType } : {}),
    ...(claims.role ? { role: claims.role } : {}),
    ...(claims.organizationId ? { organizationId: claims.organizationId } : {}),
    ...(claims.membershipId ? { membershipId: claims.membershipId } : {}),
  };
  return jwt.sign(
    payload,
    process.env.JWT_SECRET || "fallback_secret_change_me",
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

/**
 * Hash raw token with SHA-256 for secure storage
 */
function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Register a new global User.
 * If company details are provided (e.g. companyName), automatically creates
 * Organization + Default Roles + Owner Membership in a transaction.
 */
async function registerUser({ name, email, password, photo = "", companyName = null }) {
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    const error = new Error("Email already registered");
    error.statusCode = 409;
    throw error;
  }

  // Hash password with bcryptjs (salt rounds: 12)
  const passwordHash = await bcrypt.hash(password, 12);

  // Check if session/transaction can run
  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
  } catch (err) {
    // If standalone replica set is not available in dev, fallback to non-transaction
    session = null;
  }

  try {
    const userDoc = new User({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      photo,
    });

    if (session) {
      await userDoc.save({ session });
    } else {
      await userDoc.save();
    }

    // Create global profile
    const profileDoc = new Profile({
      user: userDoc._id,
    });
    if (session) {
      await profileDoc.save({ session });
    } else {
      await profileDoc.save();
    }

    let organization = null;
    let membership = null;

    if (companyName && companyName.trim()) {
      const cleanName = companyName.trim();
      let baseSlug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (!baseSlug) baseSlug = "company";

      let slug = baseSlug;
      let counter = 1;
      while (await Organization.findOne({ slug })) {
        slug = `${baseSlug}-${counter++}`;
      }

      const orgDoc = new Organization({
        name: cleanName,
        slug,
        email: normalizedEmail,
      });

      if (session) {
        await orgDoc.save({ session });
      } else {
        await orgDoc.save();
      }
      organization = orgDoc;

      // Seed default organization roles (Admin, Manager, Sales Executive, Employee)
      const roles = await createDefaultRolesForOrganization(orgDoc._id, session);

      // Create owner membership with Admin role
      const memDoc = new Membership({
        user: userDoc._id,
        organization: orgDoc._id,
        role: roles["Admin"]._id,
        jobTitle: "Owner",
        status: "active",
      });

      if (session) {
        await memDoc.save({ session });
      } else {
        await memDoc.save();
      }
      membership = memDoc;
    }

    if (session) {
      await session.commitTransaction();
      session.endSession();
    }

    const token = generateAuthToken(userDoc);

    return {
      user: {
        id: userDoc._id,
        name: userDoc.name,
        email: userDoc.email,
        photo: userDoc.photo,
      },
      organization: organization
        ? {
            id: organization._id,
            name: organization.name,
            slug: organization.slug,
          }
        : null,
      membership: membership
        ? {
            id: membership._id,
            role: "Admin",
            status: membership.status,
          }
        : null,
      token,
    };
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      session.endSession();
    }
    throw error;
  }
}

/**
 * Login user and retrieve their accessible organizations
 */
async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
  if (!user) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  if (!user.isActive) {
    const error = new Error("Account has been deactivated. Please contact support.");
    error.statusCode = 403;
    throw error;
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  // Retrieve all active memberships for this user
  const memberships = await Membership.find({
    user: user._id,
    status: "active",
  })
    .populate({
      path: "organization",
      match: { status: "active" },
      select: "name slug logo status companySize",
    })
    .populate({
      path: "role",
      select: "name isSystemRole",
    })
    .populate({
      path: "department",
      select: "name",
    });

  // Filter out any where organization was soft-deleted or non-active
  const accessibleMemberships = memberships
    .filter((m) => m.organization != null)
    .map((m) => ({
      membershipId: m._id,
      organization: m.organization,
      role: m.role ? m.role.name : null,
      department: m.department ? m.department.name : null,
      jobTitle: m.jobTitle,
      joinedAt: m.joinedAt,
    }));

  const token = generateAuthToken(user);

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      photo: user.photo,
    },
    memberships: accessibleMemberships,
    token,
  };
}

/**
 * Select or switch organization context for an authenticated user
 */
async function switchOrganization(userId, organizationId) {
  const membership = await Membership.findOne({
    user: userId,
    organization: organizationId,
    status: "active",
  })
    .populate({
      path: "organization",
      match: { status: "active" },
    })
    .populate({
      path: "role",
      match: { isActive: true },
      populate: {
        path: "permissions",
      },
    })
    .populate("department");

  if (!membership || !membership.organization) {
    const error = new Error("Organization access denied: no active membership found.");
    error.statusCode = 403;
    throw error;
  }

  // Cross-tenant validation: ensure role belongs to target organization
  if (membership.role.organization.toString() !== organizationId.toString()) {
    const error = new Error("Security violation: Role mismatch across organizations.");
    error.statusCode = 403;
    throw error;
  }

  return {
    organization: {
      id: membership.organization._id,
      name: membership.organization.name,
      slug: membership.organization.slug,
      logo: membership.organization.logo,
      companySize: membership.organization.companySize,
    },
    membership: {
      id: membership._id,
      jobTitle: membership.jobTitle,
      joinedAt: membership.joinedAt,
    },
    role: {
      id: membership.role._id,
      name: membership.role.name,
      isSystemRole: membership.role.isSystemRole,
    },
    department: membership.department
      ? {
          id: membership.department._id,
          name: membership.department.name,
        }
      : null,
    permissions: (membership.role.permissions || []).map((p) => p.name),
  };
}

/**
 * Invite a user to an organization
 */
async function inviteMember({
  organizationId,
  invitedByMembershipId,
  email,
  roleId,
  departmentId = null,
}) {
  const normalizedEmail = email.toLowerCase().trim();

  // 1. Validate inviter membership
  const inviterMembership = await Membership.findById(invitedByMembershipId);
  if (
    !inviterMembership ||
    inviterMembership.organization.toString() !== organizationId.toString() ||
    inviterMembership.status !== "active"
  ) {
    const error = new Error("Inviter does not have an active membership in this organization.");
    error.statusCode = 403;
    throw error;
  }

  // 2. Validate Role belongs to this organization
  const role = await Role.findOne({
    _id: roleId,
    organization: organizationId,
    isActive: true,
  });
  if (!role) {
    const error = new Error("Role not found in this organization or is inactive.");
    error.statusCode = 400;
    throw error;
  }

  // 3. Validate Department belongs to this organization if provided
  if (departmentId) {
    const department = await Department.findOne({
      _id: departmentId,
      organization: organizationId,
      isActive: true,
    });
    if (!department) {
      const error = new Error("Department not found in this organization or is inactive.");
      error.statusCode = 400;
      throw error;
    }
  }

  // 4. Check if user already has active membership in this organization
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    const existingMembership = await Membership.findOne({
      user: existingUser._id,
      organization: organizationId,
    });
    if (existingMembership && existingMembership.status === "active") {
      const error = new Error("User is already an active member of this organization.");
      error.statusCode = 409;
      throw error;
    }
  }

  // 5. Prevent duplicate active pending invitation
  const activePendingInvite = await Invitation.findOne({
    organization: organizationId,
    email: normalizedEmail,
    status: "pending",
    expiresAt: { $gt: new Date() },
  });
  if (activePendingInvite) {
    const error = new Error("An active pending invitation already exists for this email.");
    error.statusCode = 409;
    throw error;
  }

  // 6. Generate cryptographically secure random token (32 bytes hex)
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days expiration

  const invitation = await Invitation.create({
    organization: organizationId,
    email: normalizedEmail,
    invitedBy: inviterMembership._id,
    role: role._id,
    department: departmentId || null,
    tokenHash,
    status: "pending",
    expiresAt,
  });

  return {
    invitation: {
      id: invitation._id,
      email: invitation.email,
      role: role.name,
      expiresAt: invitation.expiresAt,
      status: invitation.status,
    },
    rawToken, // Sent to user via email/invite link
  };
}

/**
 * Accept an organization invitation using the raw token
 */
async function acceptInvitation({ rawToken, userId }) {
  if (!rawToken) {
    const error = new Error("Invitation token is required.");
    error.statusCode = 400;
    throw error;
  }

  const tokenHash = hashToken(rawToken);

  const invitation = await Invitation.findOne({
    tokenHash,
    status: "pending",
  }).select("+tokenHash");

  if (!invitation) {
    const error = new Error("Invalid, accepted, or revoked invitation token.");
    error.statusCode = 404;
    throw error;
  }

  if (new Date() > invitation.expiresAt) {
    invitation.status = "expired";
    await invitation.save();
    const error = new Error("Invitation has expired.");
    error.statusCode = 410;
    throw error;
  }

  const user = await User.findById(userId);
  if (!user) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  // Verify the invitation matches user email
  if (user.email.toLowerCase().trim() !== invitation.email.toLowerCase().trim()) {
    const error = new Error(
      `Invitation was sent to ${invitation.email}, but logged in user is ${user.email}.`
    );
    error.statusCode = 403;
    throw error;
  }

  // Cross-tenant verification: verify Role and Department still belong to the organization
  const role = await Role.findOne({
    _id: invitation.role,
    organization: invitation.organization,
    isActive: true,
  });
  if (!role) {
    const error = new Error("Assigned role in invitation is no longer valid or active.");
    error.statusCode = 400;
    throw error;
  }

  if (invitation.department) {
    const department = await Department.findOne({
      _id: invitation.department,
      organization: invitation.organization,
      isActive: true,
    });
    if (!department) {
      const error = new Error("Assigned department in invitation is no longer active.");
      error.statusCode = 400;
      throw error;
    }
  }

  // Check if membership already exists (e.g. was removed or previously created)
  let membership = await Membership.findOne({
    user: user._id,
    organization: invitation.organization,
  });

  if (membership) {
    if (membership.status === "active") {
      const error = new Error("User is already an active member of this organization.");
      error.statusCode = 409;
      throw error;
    }
    // Reactivate membership with new role and department
    membership.role = invitation.role;
    membership.department = invitation.department;
    membership.status = "active";
    membership.joinedAt = new Date();
    await membership.save();
  } else {
    membership = await Membership.create({
      user: user._id,
      organization: invitation.organization,
      role: invitation.role,
      department: invitation.department,
      status: "active",
      joinedAt: new Date(),
    });
  }

  // Mark invitation accepted and retain for audit history
  invitation.status = "accepted";
  invitation.acceptedAt = new Date();
  invitation.acceptedBy = user._id;
  invitation.acceptedMembership = membership._id;
  await invitation.save();

  return {
    message: "Invitation accepted successfully",
    membership: {
      id: membership._id,
      organization: invitation.organization,
      role: role.name,
      status: membership.status,
    },
  };
}

/**
 * Register a pre-hashed user (used after email OTP verification).
 */
async function registerUserWithHash({ name, email, passwordHash, photo = "", companyName = null }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    const error = new Error("Email already registered");
    error.statusCode = 409;
    throw error;
  }

  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
  } catch (err) {
    session = null;
  }

  try {
    const userDoc = new User({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      photo,
    });

    if (session) await userDoc.save({ session });
    else await userDoc.save();

    const profileDoc = new Profile({ user: userDoc._id });
    if (session) await profileDoc.save({ session });
    else await profileDoc.save();

    let organization = null;
    let membership = null;

    if (companyName && companyName.trim()) {
      const cleanName = companyName.trim();
      let baseSlug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (!baseSlug) baseSlug = "company";

      let slug = baseSlug;
      let counter = 1;
      while (await Organization.findOne({ slug })) {
        slug = `${baseSlug}-${counter++}`;
      }

      const orgDoc = new Organization({
        name: cleanName,
        slug,
        owner: userDoc._id,
      });
      if (session) await orgDoc.save({ session });
      else await orgDoc.save();

      const roleDocs = await createDefaultRolesForOrganization(orgDoc._id, session);
      const ownerRole = roleDocs.find((r) => r.name === "OWNER");

      const membershipDoc = new Membership({
        user: userDoc._id,
        organization: orgDoc._id,
        role: ownerRole._id,
        status: "active",
      });
      if (session) await membershipDoc.save({ session });
      else await membershipDoc.save();

      organization = { id: orgDoc._id, name: orgDoc.name, slug: orgDoc.slug };
      membership = { id: membershipDoc._id, role: ownerRole.name, status: membershipDoc.status };
    }

    if (session) await session.commitTransaction();

    const token = generateAuthToken(userDoc);
    return {
      user: {
        id: userDoc._id,
        name: userDoc.name,
        email: userDoc.email,
        photo: userDoc.photo,
      },
      organization,
      membership,
      token,
    };
  } catch (err) {
    if (session) await session.abortTransaction();
    throw err;
  } finally {
    if (session) session.endSession();
  }
}

module.exports = {
  registerUser,
  registerUserWithHash,
  loginUser,
  switchOrganization,
  inviteMember,
  acceptInvitation,
  hashToken,
  generateAuthToken,
};


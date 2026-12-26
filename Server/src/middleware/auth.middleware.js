const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { User, Membership, Organization, Role, Department } = require("../model/auth");

/**
 * Verifies JWT and attaches authenticated global user (req.user)
 */
const authenticate = async (req, res, next) => {
  try {
    let token = null;

    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    } else if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. No token provided.",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "fallback_secret_change_me"
    );

    const rawUserId = decoded.userId;
    let user = null;

    if (mongoose.Types.ObjectId.isValid(String(rawUserId || ""))) {
      user = await User.findById(rawUserId);
    } else if (
      (decoded.role === "PLATFORM_ADMIN" ||
        decoded.accountType === "PLATFORM_ADMIN") &&
      isAdminEmail(String(rawUserId || ""))
    ) {
      const adminEmail = String(rawUserId).trim().toLowerCase();
      user = await User.findOne({ email: adminEmail });
      if (!user) {
        const randomHash = await bcrypt.hash(
          crypto.randomBytes(32).toString("hex"),
          12
        );
        user = await User.create({
          name: "Super Admin",
          email: adminEmail,
          passwordHash: randomHash,
          emailVerifiedAt: new Date(),
          isActive: true,
          status: "ACTIVE",
        });
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your user account has been deactivated.",
      });
    }

    req.user = user;
    req.userId = user._id;

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Authentication token expired. Please log in again.",
      });
    }
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token.",
    });
  }
};

/**
 * Validates tenant access based on selected Organization ID.
 * Resolves Membership -> Role -> Permissions.
 * Supports organization ID passed via headers ('x-organization-id'), query ('organizationId'), or route params.
 */
const requireOrganization = (options = { optional: false }) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Authentication required before resolving organization context.",
        });
      }

      const organizationId =
        req.headers["x-organization-id"] ||
        req.query.organizationId ||
        req.body?.organizationId ||
        req.params?.organizationId;

      if (!organizationId) {
        if (options.optional) {
          return next();
        }
        return res.status(400).json({
          success: false,
          message: "Organization ID is required in 'x-organization-id' header or request params.",
        });
      }

      // Check organization status first
      const organization = await Organization.findById(organizationId);
      if (!organization) {
        return res.status(404).json({
          success: false,
          message: "Organization not found.",
        });
      }

      if (organization.status !== "active") {
        return res.status(403).json({
          success: false,
          message: `Organization is currently ${organization.status}. Access denied.`,
        });
      }

      // Find active membership matching authenticated user and target organization
      const membership = await Membership.findOne({
        user: req.user._id,
        organization: organizationId,
        status: "active",
      })
        .populate({
          path: "role",
          match: { isActive: true },
          populate: {
            path: "permissions",
          },
        })
        .populate("department");

      if (!membership) {
        return res.status(403).json({
          success: false,
          message: "Organization access denied: You do not have an active membership in this organization.",
        });
      }

      if (!membership.role) {
        return res.status(403).json({
          success: false,
          message: "Active membership does not have an active assigned role.",
        });
      }

      // Validate cross-tenant safety: verify role belongs to this organization
      if (membership.role.organization.toString() !== organizationId.toString()) {
        return res.status(403).json({
          success: false,
          message: "Security violation: Membership role does not belong to the target organization.",
        });
      }

      // Attach context to request
      req.membership = membership;
      req.organization = organization;
      req.organizationId = organization._id;
      req.role = membership.role;
      req.permissions = (membership.role.permissions || []).map((p) => p.name);

      next();
    } catch (error) {
      console.error("requireOrganization middleware error:", error);
      return res.status(500).json({
        success: false,
        message: "Internal server error resolving organization context.",
      });
    }
  };
};

/**
 * Checks whether the current organization membership holds the specified permission(s).
 * @param {string|string[]} requiredPermissions - single or array of permission names (e.g. 'leads.create')
 * @param {boolean} requireAll - if multiple permissions, whether all must match (default: false, meaning any)
 */
const requirePermission = (requiredPermissions, requireAll = false) => {
  const permList = Array.isArray(requiredPermissions)
    ? requiredPermissions
    : [requiredPermissions];

  return (req, res, next) => {
    if (!req.membership || !req.permissions) {
      return res.status(403).json({
        success: false,
        message: "Organization context and membership permissions not established.",
      });
    }

    const userPerms = new Set(req.permissions);

    const hasAccess = requireAll
      ? permList.every((p) => userPerms.has(p))
      : permList.some((p) => userPerms.has(p));

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Missing required permission(s): ${permList.join(", ")}`,
      });
    }

    next();
  };
};

const { isAdminEmail } = require("../Config/admin.config");

const requirePlatformAdmin = (req, res, next) => {
  if (!req.user || !isAdminEmail(req.user.email)) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Platform Admin access required.",
    });
  }
  next();
};

module.exports = {
  authenticate,
  requireOrganization,
  requirePermission,
  requirePlatformAdmin,
};


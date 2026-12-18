const { cloudinary } = require("../Config/cloudinary");
const authService = require("../services/auth.service");
const registrationService = require("../services/registration.service");
const portalService = require("../services/portal.service");
const passwordResetService = require("../services/passwordReset.service");

// Helper to set HTTP-only cookie
const setAuthCookie = (res, token) => {
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

/**
 * Register global user (optionally creating an initial organization)
 */
const register = async (req, res) => {
  try {
    const {
      fullName,
      name,
      email,
      password,
     
      organizationName,
      companyName,
    } = req.body;

    const result = await registrationService.initiateRegistration({
      fullName: fullName || name,
      email,
      password,
      organizationName: organizationName || companyName,
    });

    return res.status(200).json({
      success: true,
      message: "Verification code sent to your email",
      data: result,
    });
  } catch (error) {
    console.error("Registration error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Registration failed",
    });
  }
};

const registerIndividual = async (req, res) => {
  try {
    const { fullName, name, email, password } = req.body;

    const result = await registrationService.initiateIndividualRegistration({
      fullName: fullName || name,
      email,
      password,
    });

    return res.status(200).json({
      success: true,
      message: "Verification code sent to your email",
      data: result,
    });
  } catch (error) {
    console.error("Individual registration error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Registration failed",
    });
  }
};

const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const result = await registrationService.verifyEmailOtp({ email, otp });

    setAuthCookie(res, result.token);

    return res.status(201).json({
      success: true,
      message: "Email verified and account created",
      user: result.user,
      organization: result.organization,
      membership: result.membership,
      token: result.token,
    });
  } catch (error) {
    console.error("Email verification error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Email verification failed",
    });
  }
};

const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;
    const result = await registrationService.resendVerificationOtp({ email });

    return res.status(200).json({
      success: true,
      message: "A new verification code has been sent to your email",
      data: result,
    });
  } catch (error) {
    console.error("Resend verification error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to resend verification code",
    });
  }
};

const verificationStatus = async (req, res) => {
  try {
    const { email } = req.query;
    const result = await registrationService.getVerificationStatus({ email });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Verification status error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to check verification status",
    });
  }
};

/**
 * Login user and retrieve accessible memberships
 */
const login = async (req, res) => {
  try {
    const { email, password, organizationId } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const result = await authService.loginUser({
      email: normalizedEmail,
      password,
    });
    const routing = portalService.resolvePortalRouting({
      user: result.user,
      memberships: result.memberships,
      selectedOrganizationId: organizationId || null,
    });

    const orgId =
      routing.organization?._id || routing.organization?.id || null;
    const activeMembership = (routing.availableMemberships || []).find(
      (m) =>
        String(m.organization?._id || m.organization?.id || m.organization) ===
        String(orgId)
    );

    const accessToken = authService.generateAuthToken(result.user, {
      accountType: routing.accountType,
      role: routing.role,
      organizationId: orgId ? String(orgId) : undefined,
      membershipId: activeMembership?._id
        ? String(activeMembership._id)
        : undefined,
    });

    setAuthCookie(res, accessToken);

    const availableOrganizations = (routing.availableMemberships || []).map(
      (m) => ({
        id: m.organization?._id || m.organization?.id || m.organization,
        name: m.organization?.name || "",
        slug: m.organization?.slug || "",
        role: m.role?.name || m.role || "EMPLOYEE",
        membershipId: m._id,
      })
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        accessToken,
        tokenType: "Bearer",
        user: {
          id: result.user.id || result.user._id,
          fullName: result.user.name,
          email: result.user.email,
          accountType: routing.accountType,
        },
        role: routing.role,
        portal: routing.portal,
        redirectTo: routing.redirectTo,
        organization: routing.organization
          ? {
              id: orgId,
              name: routing.organization.name,
              slug: routing.organization.slug,
            }
          : null,
        requiresOrganizationSelection: routing.requiresOrganizationSelection,
        ...(routing.requiresOrganizationSelection
          ? { availableOrganizations }
          : {}),
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || "Login failed",
    });
  }
};

/**
 * Organization switching: select an organization to enter
 */
const switchOrganization = async (req, res) => {
  try {
    const { organizationId } = req.body;
    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "organizationId is required.",
      });
    }

    const result = await authService.switchOrganization(req.user._id, organizationId);

    return res.status(200).json({
      success: true,
      message: "Organization context switched successfully",
      data: result,
    });
  } catch (error) {
    console.error("switchOrganization error:", error);
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to switch organization",
    });
  }
};

/**
 * Get current authenticated user profile and memberships
 */
const getMe = async (req, res) => {
  try {
    const { User, Membership } = require("../model/auth");
    const user = await User.findById(req.user._id);

    const memberships = await Membership.find({
      user: req.user._id,
      status: "active",
    })
      .populate("organization", "name slug logo status companySize")
      .populate("role", "name")
      .populate("department", "name");

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        photo: user.photo,
      },
      memberships: memberships.map((m) => ({
        id: m._id,
        organization: m.organization,
        role: m.role?.name,
        department: m.department?.name,
        jobTitle: m.jobTitle,
      })),
    });
  } catch (error) {
    console.error("getMe error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch user context",
    });
  }
};

/**
 * Invite a member to the current organization
 */
const invite = async (req, res) => {
  try {
    const { email, roleId, departmentId } = req.body;

    if (!email || !roleId) {
      return res.status(400).json({
        success: false,
        message: "Email and roleId are required to send an invitation.",
      });
    }

    const result = await authService.inviteMember({
      organizationId: req.organizationId,
      invitedByMembershipId: req.membership._id,
      email,
      roleId,
      departmentId,
    });

    return res.status(201).json({
      success: true,
      message: "Invitation generated successfully",
      invitation: result.invitation,
      rawToken: result.rawToken,
    });
  } catch (error) {
    console.error("Invite member error:", error);
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to invite member",
    });
  }
};

/**
 * Accept an organization invitation
 */
const acceptInvitation = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Invitation token is required.",
      });
    }

    const result = await authService.acceptInvitation({
      rawToken: token,
      userId: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      membership: result.membership,
    });
  } catch (error) {
    console.error("Accept invitation error:", error);
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to accept invitation",
    });
  }
};

/**
 * Logout user by clearing auth cookie
 */
const logout = async (req, res) => {
  res.clearCookie("token");
  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

const selectOrganization = async (req, res) => {
  try {
    const { organizationId } = req.body;
    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "organizationId is required.",
      });
    }

    const switched = await authService.switchOrganization({
      userId: req.user._id,
      organizationId,
    });

    const routing = portalService.resolvePortalRouting({
      user: req.user,
      memberships: [switched.membership],
      selectedOrganizationId: organizationId,
    });

    const accessToken = authService.generateAuthToken(req.user, {
      accountType: routing.accountType,
      role: routing.role,
      organizationId: String(organizationId),
      membershipId: String(switched.membership._id),
    });

    setAuthCookie(res, accessToken);

    return res.status(200).json({
      success: true,
      message: "Organization selected",
      data: {
        accessToken,
        tokenType: "Bearer",
        role: routing.role,
        portal: routing.portal,
        redirectTo: routing.redirectTo,
        organization: switched.organization,
      },
    });
  } catch (error) {
    console.error("Select organization error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to select organization",
    });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const result = await passwordResetService.requestPasswordReset({ email });
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to process password reset request",
    });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    const result = await passwordResetService.resetPassword({
      token,
      newPassword,
    });
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Reset password error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to reset password",
    });
  }
};

module.exports = {
  register,
  registerIndividual,
  verifyEmail,
  resendVerification,
  verificationStatus,
  login,
  selectOrganization,
  forgotPassword,
  resetPassword,
  switchOrganization,
  getMe,
  invite,
  acceptInvitation,
  logout,
};

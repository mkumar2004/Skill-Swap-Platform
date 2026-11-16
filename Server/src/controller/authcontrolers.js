const { cloudinary } = require("../Config/cloudinary");
const authService = require("../services/auth.service");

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
    const { name, email, password, companyName } = req.body;

    // Optional Cloudinary photo upload
    let photoUrl = "";
    if (req.file) {
      try {
        const result = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "crm/users" },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(req.file.buffer);
        });
        photoUrl = result.secure_url;
      } catch (uploadErr) {
        console.warn("Cloudinary upload failed or unconfigured, proceeding without photo:", uploadErr.message);
      }
    }

    const result = await authService.registerUser({
      name,
      email,
      password,
      photo: photoUrl,
      companyName,
    });

    setAuthCookie(res, result.token);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user: result.user,
      organization: result.organization,
      membership: result.membership,
      token: result.token,
    });
  } catch (error) {
    console.error("Registration error:", error);
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || "Registration failed",
    });
  }
};

/**
 * Login user and retrieve accessible memberships
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const result = await authService.loginUser({ email, password });

    setAuthCookie(res, result.token);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: result.user,
      memberships: result.memberships,
      token: result.token,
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

module.exports = {
  register,
  login,
  switchOrganization,
  getMe,
  invite,
  acceptInvitation,
  logout,
};

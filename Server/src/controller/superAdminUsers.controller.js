const {
  listUsers,
  getUserById,
  updateUserStatus,
  getUserActivity,
} = require("../services/superAdminUsers.service");

const getAllUsers = async (req, res) => {
  try {
    const data = await listUsers(req.query);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminUsers] listUsers error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch users.",
    });
  }
};

const getUserDetails = async (req, res) => {
  try {
    const data = await getUserById(req.params.userId);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminUsers] getUserDetails error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch user details.",
    });
  }
};

const changeUserStatus = async (req, res) => {
  try {
    const { status, reason } = req.body || {};
    const data = await updateUserStatus({
      userId: req.params.userId,
      status,
      reason,
      actor: req.user,
      ipAddress: req.ip || req.headers["x-forwarded-for"] || "",
      userAgent: req.headers["user-agent"] || "",
      requestId: req.headers["x-request-id"] || "",
    });
    return res.status(200).json({
      success: true,
      message: `User status updated to ${data.status}.`,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminUsers] changeUserStatus error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update user status.",
    });
  }
};

const getActivity = async (req, res) => {
  try {
    const data = await getUserActivity({
      userId: req.params.userId,
      query: req.query,
    });
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminUsers] getActivity error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch user activity.",
    });
  }
};

module.exports = {
  getAllUsers,
  getUserDetails,
  changeUserStatus,
  getActivity,
};


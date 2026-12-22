const {
  listEmployees,
  getEmployeeById,
  getEmployeeStatistics,
  listDepartments,
  getEmployeeMemberships,
  getEmployeeActivity,
} = require("../services/superAdminEmployees.service");

const getAllEmployees = async (req, res) => {
  try {
    const data = await listEmployees(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminEmployees] listEmployees error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch employees.",
    });
  }
};

const getStatistics = async (req, res) => {
  try {
    const data = await getEmployeeStatistics(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminEmployees] getStatistics error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch employee statistics.",
    });
  }
};

const getDepartments = async (req, res) => {
  try {
    const data = await listDepartments(req.query);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminEmployees] getDepartments error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch departments.",
    });
  }
};

const getEmployeeDetails = async (req, res) => {
  try {
    const data = await getEmployeeById(req.params.userId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminEmployees] getEmployeeDetails error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch employee details.",
    });
  }
};

const getMemberships = async (req, res) => {
  try {
    const data = await getEmployeeMemberships({
      userId: req.params.userId,
      query: req.query,
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminEmployees] getMemberships error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch employee memberships.",
    });
  }
};

const getActivity = async (req, res) => {
  try {
    const data = await getEmployeeActivity({
      userId: req.params.userId,
      query: req.query,
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("[SuperAdminEmployees] getActivity error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch employee activity.",
    });
  }
};

module.exports = {
  getAllEmployees,
  getStatistics,
  getDepartments,
  getEmployeeDetails,
  getMemberships,
  getActivity,
};


const {
  listEmployees,
  getEmployeeDetails,
  getEmployeeStatistics,
  getDepartmentEmployees,
  getEmployeeMemberships,
  getEmployeeActivity,
} = require("../services/superAdminEmployees.service");

const getAllEmployees = async (req, res) => {
  try {
    const data = await listEmployees(req.query);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminEmployees] getAllEmployees error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch employees.",
    });
  }
};

const getEmployeeById = async (req, res) => {
  try {
    const data = await getEmployeeDetails(req.params.userId);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminEmployees] getEmployeeById error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch employee details.",
    });
  }
};

const getStatistics = async (req, res) => {
  try {
    const data = await getEmployeeStatistics(req.query);
    return res.status(200).json({
      success: true,
      data,
    });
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
    const data = await getDepartmentEmployees(req.query);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("[SuperAdminEmployees] getDepartments error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch department statistics.",
    });
  }
};

const getMemberships = async (req, res) => {
  try {
    const data = await getEmployeeMemberships(req.params.userId, req.query);
    return res.status(200).json({
      success: true,
      data,
    });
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
    const data = await getEmployeeActivity(req.params.userId, req.query);
    return res.status(200).json({
      success: true,
      data,
    });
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
  getEmployeeById,
  getStatistics,
  getDepartments,
  getMemberships,
  getActivity,
};

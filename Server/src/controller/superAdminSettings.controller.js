const {
  getAllSettings,
  getSettingsByCategory,
  updateSettings,
  updateSettingsByCategory,
} = require("../services/superAdminSettings.service");

const handleGetAll = async (req, res) => {
  try {
    const data = await getAllSettings();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch platform settings.",
    });
  }
};

const handleGetByCategory = async (req, res) => {
  try {
    const data = await getSettingsByCategory(req.params.category);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch category settings.",
    });
  }
};

const handleUpdateAll = async (req, res) => {
  try {
    const data = await updateSettings({
      updates: req.body,
      actor: req.user,
      ipAddress: req.ip || req.headers["x-forwarded-for"] || "",
      userAgent: req.headers["user-agent"] || "",
      requestId: req.headers["x-request-id"] || "",
    });
    return res.status(200).json({
      success: true,
      message: "Platform settings updated successfully.",
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update platform settings.",
    });
  }
};

const handleUpdateByCategory = async (req, res) => {
  try {
    const data = await updateSettingsByCategory({
      category: req.params.category,
      updates: req.body,
      actor: req.user,
      ipAddress: req.ip || req.headers["x-forwarded-for"] || "",
      userAgent: req.headers["user-agent"] || "",
      requestId: req.headers["x-request-id"] || "",
    });
    return res.status(200).json({
      success: true,
      message: `Category '${data.category}' settings updated successfully.`,
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update category settings.",
    });
  }
};

module.exports = {
  handleGetAll,
  handleGetByCategory,
  handleUpdateAll,
  handleUpdateByCategory,
};


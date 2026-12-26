const express = require("express");
const cors = require("cors");
const cp = require("cookie-parser");
const app = express();
const helmet = require("helmet");
const morgan = require("morgan");
const authrRoutes = require("./router/authRoutes");
const superAdminAuthRoutes = require("./router/superAdminAuth.routes");
const superAdminOverviewRoutes = require("./router/superAdminOverview.routes");
const superAdminUsersRoutes = require("./router/superAdminUsers.routes");
const superAdminOrganizationsRoutes = require("./router/superAdminOrganizations.routes");
const superAdminEmployeesRoutes = require("./router/superAdminEmployees.routes");
const superAdminCommunicationsRoutes = require("./router/superAdminCommunications.routes");
const superAdminSystemRoutes = require("./router/superAdminSystem.routes");
const superAdminSecurityRoutes = require("./router/superAdminSecurity.routes");
const superAdminSettingsRoutes = require("./router/superAdminSettings.routes");
const superAdminPlatformRoutes = require("./router/superAdminPlatform.routes");
const superAdminBillingRoutes = require("./router/superAdminBilling.routes");
const superAdminAnalyticsRoutes = require("./router/superAdminAnalytics.routes");
const superAdminSupportRoutes = require("./router/superAdminSupport.routes");
const healthRoutes = require("./router/health.routes.js");

const allowedOrigins = [
  process.env.APP_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(helmet());
app.use(express.json());
app.use(cp());
app.use(morgan("dev"));

// API routes
app.use("/api/v1/auth", authrRoutes);
app.use("/api/super-admin/auth", superAdminAuthRoutes);
app.use("/api/v1/super-admin/auth", superAdminAuthRoutes);
app.use("/api/super-admin", superAdminOverviewRoutes);
app.use("/api/v1/super-admin", superAdminOverviewRoutes);
app.use("/api/super-admin", superAdminUsersRoutes);
app.use("/api/v1/super-admin", superAdminUsersRoutes);
app.use("/api/super-admin", superAdminOrganizationsRoutes);
app.use("/api/v1/super-admin", superAdminOrganizationsRoutes);
app.use("/api/super-admin", superAdminEmployeesRoutes);
app.use("/api/v1/super-admin", superAdminEmployeesRoutes);
app.use("/api/super-admin", superAdminCommunicationsRoutes);
app.use("/api/v1/super-admin", superAdminCommunicationsRoutes);
app.use("/api/super-admin", superAdminSystemRoutes);
app.use("/api/v1/super-admin", superAdminSystemRoutes);
app.use("/api/super-admin", superAdminSecurityRoutes);
app.use("/api/v1/super-admin", superAdminSecurityRoutes);
app.use("/api/super-admin", superAdminSettingsRoutes);
app.use("/api/v1/super-admin", superAdminSettingsRoutes);
app.use("/api/super-admin", superAdminPlatformRoutes);
app.use("/api/v1/super-admin", superAdminPlatformRoutes);
app.use("/api/super-admin", superAdminBillingRoutes);
app.use("/api/v1/super-admin", superAdminBillingRoutes);
app.use("/api/super-admin", superAdminAnalyticsRoutes);
app.use("/api/v1/super-admin", superAdminAnalyticsRoutes);
app.use("/api/super-admin", superAdminSupportRoutes);
app.use("/api/v1/super-admin", superAdminSupportRoutes);
app.use("/api/v1/health", healthRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Kairo CRM API is running",
  });
});

app.use((err, req, res, next) => {
  console.error("[Express Error]", err.message);
  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

module.exports = app;

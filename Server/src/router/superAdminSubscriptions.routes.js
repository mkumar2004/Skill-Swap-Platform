const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const {
  getOverview,
  getAllSubscriptions,
  getSubscriptionById,
  getAllPlans,
  getPlanDetails,
  getRevenue,
  getTransactions,
  getUsage,
  getTrends,
  getExpiring,
} = require("../controller/superAdminSubscriptions.controller");

router.use(authenticate, requirePlatformAdmin);

router.get("/subscriptions/overview", getOverview);
router.get("/subscriptions/usage", getUsage);
router.get("/subscriptions/trends", getTrends);
router.get("/subscriptions/expiring", getExpiring);
router.get("/subscriptions", getAllSubscriptions);
router.get("/subscriptions/:subscriptionId", getSubscriptionById);

router.get("/plans", getAllPlans);
router.get("/plans/:planId", getPlanDetails);

router.get("/revenue/overview", getRevenue);
router.get("/payments/transactions", getTransactions);

module.exports = router;

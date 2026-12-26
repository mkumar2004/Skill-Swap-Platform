const express = require("express");
const router = express.Router();
const {
  authenticate,
  requirePlatformAdmin,
} = require("../middleware/auth.middleware");
const ctrl = require("../controller/superAdminBilling.controller");

router.use(authenticate, requirePlatformAdmin);

// Plans
router.get("/billing/plans", ctrl.handleListPlans);
router.get("/billing/plans/:planId", ctrl.handleGetPlan);
router.post("/billing/plans", ctrl.handleCreatePlan);
router.patch("/billing/plans/:planId", ctrl.handleUpdatePlan);
router.patch("/billing/plans/:planId/status", ctrl.handleUpdatePlanStatus);

// Subscriptions
router.get("/billing/subscriptions", ctrl.handleListSubscriptions);
router.get("/billing/subscriptions/:subscriptionId", ctrl.handleGetSubscription);

// Payments & Transactions
router.get("/billing/payments", ctrl.handleListTransactions);
router.get("/billing/payments/:id", ctrl.handleGetTransaction);
router.get("/billing/transactions", ctrl.handleListTransactions);
router.get("/billing/transactions/:id", ctrl.handleGetTransaction);

// Revenue Analytics
router.get("/billing/revenue/overview", ctrl.handleRevenueOverview);
router.get("/billing/revenue/trends", ctrl.handleRevenueTrends);
router.get("/billing/revenue/by-plan", ctrl.handlePlanDistribution);
router.get("/billing/revenue/payment-stats", ctrl.handlePaymentStats);

module.exports = router;


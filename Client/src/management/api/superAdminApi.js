import { baseApi } from "./baseApi";

export const superAdminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSuperAdminOverview: builder.query({
      query: (period = "30d") => ({
        url: "/super-admin/overview",
        params: { period },
      }),
      providesTags: (_result, _error, period) => [
        { type: "SuperAdminOverview", id: period },
      ],
    }),
    getSuperAdminUsers: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/users",
        params,
      }),
      providesTags: ["SuperAdminUsers"],
    }),
    getSuperAdminUserDetails: builder.query({
      query: (userId) => `/super-admin/users/${userId}`,
      providesTags: (_result, _error, userId) => [
        { type: "SuperAdminUsers", id: userId },
      ],
    }),
    updateSuperAdminUserStatus: builder.mutation({
      query: ({ userId, status, reason }) => ({
        url: `/super-admin/users/${userId}/status`,
        method: "PATCH",
        body: { status, reason },
      }),
      invalidatesTags: (_result, _error, { userId }) => [
        "SuperAdminUsers",
        { type: "SuperAdminUsers", id: userId },
      ],
    }),
    getSuperAdminUserActivity: builder.query({
      query: ({ userId, ...params }) => ({
        url: `/super-admin/users/${userId}/activity`,
        params,
      }),
    }),
    getSuperAdminOrganizations: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/organizations",
        params,
      }),
      providesTags: ["SuperAdminOrganizations"],
    }),
    getSuperAdminOrganizationDetails: builder.query({
      query: (organizationId) => `/super-admin/organizations/${organizationId}`,
      providesTags: (_result, _error, organizationId) => [
        { type: "SuperAdminOrganizations", id: organizationId },
      ],
    }),
    updateSuperAdminOrganizationStatus: builder.mutation({
      query: ({ organizationId, status, reason }) => ({
        url: `/super-admin/organizations/${organizationId}/status`,
        method: "PATCH",
        body: { status, reason },
      }),
      invalidatesTags: (_result, _error, { organizationId }) => [
        "SuperAdminOrganizations",
        { type: "SuperAdminOrganizations", id: organizationId },
      ],
    }),
    getSuperAdminOrganizationVerification: builder.query({
      query: (organizationId) =>
        `/super-admin/organizations/${organizationId}/verification`,
      providesTags: (_result, _error, organizationId) => [
        { type: "SuperAdminOrganizations", id: `verify-${organizationId}` },
      ],
    }),
    updateSuperAdminOrganizationVerification: builder.mutation({
      query: ({ organizationId, status, rejectionReason, reviewNotes }) => ({
        url: `/super-admin/organizations/${organizationId}/verification`,
        method: "PATCH",
        body: { status, rejectionReason, reviewNotes },
      }),
      invalidatesTags: (_result, _error, { organizationId }) => [
        "SuperAdminOrganizations",
        { type: "SuperAdminOrganizations", id: organizationId },
        { type: "SuperAdminOrganizations", id: `verify-${organizationId}` },
      ],
    }),
    getSuperAdminOrganizationMembers: builder.query({
      query: ({ organizationId, ...params }) => ({
        url: `/super-admin/organizations/${organizationId}/members`,
        params,
      }),
    }),
    getSuperAdminOrganizationSubscription: builder.query({
      query: (organizationId) =>
        `/super-admin/organizations/${organizationId}/subscription`,
    }),
    getSuperAdminOrganizationActivity: builder.query({
      query: ({ organizationId, ...params }) => ({
        url: `/super-admin/organizations/${organizationId}/activity`,
        params,
      }),
    }),
    getSuperAdminEmployees: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/employees",
        params,
      }),
      providesTags: ["SuperAdminEmployees"],
    }),
    getSuperAdminEmployeeDetails: builder.query({
      query: (userId) => `/super-admin/employees/${userId}`,
      providesTags: (_result, _error, userId) => [
        { type: "SuperAdminEmployees", id: userId },
      ],
    }),
    getSuperAdminEmployeeStatistics: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/employees/statistics",
        params,
      }),
      providesTags: ["SuperAdminEmployees"],
    }),
    getSuperAdminEmployeeDepartments: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/employees/departments",
        params,
      }),
      providesTags: ["SuperAdminEmployees"],
    }),
    getSuperAdminEmployeeMemberships: builder.query({
      query: ({ userId, ...params }) => ({
        url: `/super-admin/employees/${userId}/memberships`,
        params,
      }),
    }),
    getSuperAdminEmployeeActivity: builder.query({
      query: ({ userId, ...params }) => ({
        url: `/super-admin/employees/${userId}/activity`,
        params,
      }),
    }),
    getSuperAdminCommunicationsOverview: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/communications/overview",
        params,
      }),
      providesTags: ["SuperAdminCommunications"],
    }),
    getSuperAdminEmailAnalytics: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/communications/emails/analytics",
        params,
      }),
      providesTags: ["SuperAdminCommunications"],
    }),
    getSuperAdminConversationAnalytics: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/communications/conversations/analytics",
        params,
      }),
      providesTags: ["SuperAdminCommunications"],
    }),
    getSuperAdminMeetingAnalytics: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/communications/meetings/analytics",
        params,
      }),
      providesTags: ["SuperAdminCommunications"],
    }),
    getSuperAdminNotificationAnalytics: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/communications/notifications/analytics",
        params,
      }),
      providesTags: ["SuperAdminCommunications"],
    }),
    getSuperAdminEnquiryAnalytics: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/communications/enquiries/analytics",
        params,
      }),
      providesTags: ["SuperAdminCommunications"],
    }),
    getSuperAdminCommunicationTrends: builder.query({
      query: (params = {}) => ({
        url: "/super-admin/communications/trends",
        params,
      }),
      providesTags: ["SuperAdminCommunications"],
    }),
    getSuperAdminOrganizationCommunications: builder.query({
      query: ({ organizationId, ...params }) => ({
        url: `/super-admin/communications/organizations/${organizationId}`,
        params,
      }),
    }),
    getSuperAdminPlans: builder.query({
      query: (params = {}) => ({ url: "/super-admin/billing/plans", params }),
      providesTags: ["SuperAdminBilling"],
    }),
    getSuperAdminPlanDetails: builder.query({
      query: (planId) => `/super-admin/billing/plans/${planId}`,
      providesTags: (_r, _e, planId) => [{ type: "SuperAdminBilling", id: planId }],
    }),
    createSuperAdminPlan: builder.mutation({
      query: (body) => ({ url: "/super-admin/billing/plans", method: "POST", body }),
      invalidatesTags: ["SuperAdminBilling"],
    }),
    updateSuperAdminPlan: builder.mutation({
      query: ({ planId, ...body }) => ({
        url: `/super-admin/billing/plans/${planId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["SuperAdminBilling"],
    }),
    updateSuperAdminPlanStatus: builder.mutation({
      query: ({ planId, isActive }) => ({
        url: `/super-admin/billing/plans/${planId}/status`,
        method: "PATCH",
        body: { isActive },
      }),
      invalidatesTags: ["SuperAdminBilling"],
    }),
    getSuperAdminSubscriptions: builder.query({
      query: (params = {}) => ({ url: "/super-admin/billing/subscriptions", params }),
      providesTags: ["SuperAdminBilling"],
    }),
    getSuperAdminSubscriptionDetails: builder.query({
      query: (subscriptionId) => `/super-admin/billing/subscriptions/${subscriptionId}`,
    }),
    getSuperAdminPayments: builder.query({
      query: (params = {}) => ({ url: "/super-admin/billing/payments", params }),
      providesTags: ["SuperAdminBilling"],
    }),
    getSuperAdminPaymentDetails: builder.query({
      query: (id) => `/super-admin/billing/payments/${id}`,
    }),
    getSuperAdminTransactions: builder.query({
      query: (params = {}) => ({ url: "/super-admin/billing/transactions", params }),
      providesTags: ["SuperAdminBilling"],
    }),
    getSuperAdminTransactionDetails: builder.query({
      query: (id) => `/super-admin/billing/transactions/${id}`,
    }),
    getSuperAdminRevenueOverview: builder.query({
      query: () => "/super-admin/billing/revenue/overview",
      providesTags: ["SuperAdminBilling"],
    }),
    getSuperAdminRevenueTrends: builder.query({
      query: (params = {}) => ({ url: "/super-admin/billing/revenue/trends", params }),
      providesTags: ["SuperAdminBilling"],
    }),
    getSuperAdminRevenueByPlan: builder.query({
      query: () => "/super-admin/billing/revenue/by-plan",
      providesTags: ["SuperAdminBilling"],
    }),
    getSuperAdminPaymentStats: builder.query({
      query: () => "/super-admin/billing/revenue/payment-stats",
      providesTags: ["SuperAdminBilling"],
    }),
    getSuperAdminAnalyticsOverview: builder.query({
      query: (period = "30d") => ({ url: "/super-admin/analytics/overview", params: { period } }),
      providesTags: ["SuperAdminAnalytics"],
    }),
    getSuperAdminAnalyticsUserGrowth: builder.query({
      query: (period = "30d") => ({ url: "/super-admin/analytics/users/growth", params: { period } }),
      providesTags: ["SuperAdminAnalytics"],
    }),
    getSuperAdminAnalyticsIndividualVsOrg: builder.query({
      query: (period = "30d") => ({ url: "/super-admin/analytics/users/individual-vs-org", params: { period } }),
      providesTags: ["SuperAdminAnalytics"],
    }),
    getSuperAdminAnalyticsOrgTrends: builder.query({
      query: (period = "30d") => ({ url: "/super-admin/analytics/organizations/trends", params: { period } }),
      providesTags: ["SuperAdminAnalytics"],
    }),
    getSuperAdminAnalyticsEmployeeGrowth: builder.query({
      query: (period = "30d") => ({ url: "/super-admin/analytics/employees/growth", params: { period } }),
      providesTags: ["SuperAdminAnalytics"],
    }),
    getSuperAdminAnalyticsEngagement: builder.query({
      query: (period = "30d") => ({ url: "/super-admin/analytics/engagement", params: { period } }),
      providesTags: ["SuperAdminAnalytics"],
    }),
    getSuperAdminAnalyticsSubscriptions: builder.query({
      query: () => "/super-admin/analytics/subscriptions",
      providesTags: ["SuperAdminAnalytics"],
    }),
    getSuperAdminAnalyticsHistorical: builder.query({
      query: (params = {}) => ({ url: "/super-admin/analytics/historical", params }),
      providesTags: ["SuperAdminAnalytics"],
    }),
    getSuperAdminSupportStats: builder.query({
      query: () => "/super-admin/support/stats",
      providesTags: ["SuperAdminSupport"],
    }),
    getSuperAdminSupportTickets: builder.query({
      query: (params = {}) => ({ url: "/super-admin/support/tickets", params }),
      providesTags: ["SuperAdminSupport"],
    }),
    getSuperAdminSupportTicketDetails: builder.query({
      query: (ticketId) => `/super-admin/support/tickets/${ticketId}`,
      providesTags: (_r, _e, ticketId) => [{ type: "SuperAdminSupport", id: ticketId }],
    }),
    assignSuperAdminSupportTicket: builder.mutation({
      query: ({ ticketId, assignedTo }) => ({
        url: `/super-admin/support/tickets/${ticketId}/assign`,
        method: "PATCH",
        body: { assignedTo },
      }),
      invalidatesTags: ["SuperAdminSupport"],
    }),
    updateSuperAdminSupportTicketStatus: builder.mutation({
      query: ({ ticketId, status }) => ({
        url: `/super-admin/support/tickets/${ticketId}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["SuperAdminSupport"],
    }),
    updateSuperAdminSupportTicketPriority: builder.mutation({
      query: ({ ticketId, priority }) => ({
        url: `/super-admin/support/tickets/${ticketId}/priority`,
        method: "PATCH",
        body: { priority },
      }),
      invalidatesTags: ["SuperAdminSupport"],
    }),
    addSuperAdminSupportTicketNote: builder.mutation({
      query: ({ ticketId, note }) => ({
        url: `/super-admin/support/tickets/${ticketId}/notes`,
        method: "POST",
        body: { note },
      }),
      invalidatesTags: (_r, _e, { ticketId }) => [
        "SuperAdminSupport",
        { type: "SuperAdminSupport", id: ticketId },
      ],
    }),
    resolveSuperAdminSupportTicket: builder.mutation({
      query: ({ ticketId, note }) => ({
        url: `/super-admin/support/tickets/${ticketId}/resolve`,
        method: "PATCH",
        body: note ? { note } : {},
      }),
      invalidatesTags: ["SuperAdminSupport"],
    }),
    getSuperAdminSystemHealth: builder.query({
      query: () => "/super-admin/system/health",
      providesTags: ["SuperAdminSystem"],
    }),
    getSuperAdminSystemDatabase: builder.query({
      query: () => "/super-admin/system/database",
      providesTags: ["SuperAdminSystem"],
    }),
    getSuperAdminSystemServer: builder.query({
      query: () => "/super-admin/system/server",
      providesTags: ["SuperAdminSystem"],
    }),
    getSuperAdminSystemApiPerformance: builder.query({
      query: () => "/super-admin/system/api-performance",
      providesTags: ["SuperAdminSystem"],
    }),
    getSuperAdminSystemErrors: builder.query({
      query: (params = {}) => ({ url: "/super-admin/system/errors", params }),
      providesTags: ["SuperAdminSystem"],
    }),
    getSuperAdminSystemServices: builder.query({
      query: () => "/super-admin/system/services",
      providesTags: ["SuperAdminSystem"],
    }),
    getSuperAdminSystemTrends: builder.query({
      query: (params = {}) => ({ url: "/super-admin/system/trends", params }),
      providesTags: ["SuperAdminSystem"],
    }),
    getSuperAdminSecurityOverview: builder.query({
      query: () => "/super-admin/security/overview",
      providesTags: ["SuperAdminSecurity"],
    }),
    getSuperAdminSecurityEvents: builder.query({
      query: (params = {}) => ({ url: "/super-admin/security/events", params }),
      providesTags: ["SuperAdminSecurity"],
    }),
    getSuperAdminSecurityEventDetails: builder.query({
      query: (eventId) => `/super-admin/security/events/${eventId}`,
      providesTags: (_r, _e, eventId) => [{ type: "SuperAdminSecurity", id: eventId }],
    }),
    getSuperAdminSecurityTrends: builder.query({
      query: (params = {}) => ({ url: "/super-admin/security/trends", params }),
      providesTags: ["SuperAdminSecurity"],
    }),
    getSuperAdminAuditLogs: builder.query({
      query: (params = {}) => ({ url: "/super-admin/audit-logs", params }),
      providesTags: ["SuperAdminSecurity"],
    }),
    getSuperAdminAuditLogDetails: builder.query({
      query: (logId) => `/super-admin/audit-logs/${logId}`,
      providesTags: (_r, _e, logId) => [{ type: "SuperAdminSecurity", id: logId }],
    }),
    getSuperAdminSettings: builder.query({
      query: () => "/super-admin/settings",
      providesTags: ["SuperAdminSettings"],
    }),
    getSuperAdminSettingsByCategory: builder.query({
      query: (category) => `/super-admin/settings/${category}`,
      providesTags: (_r, _e, category) => [{ type: "SuperAdminSettings", id: category }],
    }),
    updateSuperAdminSettings: builder.mutation({
      query: (body) => ({
        url: "/super-admin/settings",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["SuperAdminSettings"],
    }),
    updateSuperAdminSettingsByCategory: builder.mutation({
      query: ({ category, ...body }) => ({
        url: `/super-admin/settings/${category}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { category }) => [
        "SuperAdminSettings",
        { type: "SuperAdminSettings", id: category },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetSuperAdminOverviewQuery,
  useGetSuperAdminUsersQuery,
  useGetSuperAdminUserDetailsQuery,
  useUpdateSuperAdminUserStatusMutation,
  useGetSuperAdminUserActivityQuery,
  useGetSuperAdminOrganizationsQuery,
  useGetSuperAdminOrganizationDetailsQuery,
  useUpdateSuperAdminOrganizationStatusMutation,
  useGetSuperAdminOrganizationVerificationQuery,
  useUpdateSuperAdminOrganizationVerificationMutation,
  useGetSuperAdminOrganizationMembersQuery,
  useGetSuperAdminOrganizationSubscriptionQuery,
  useGetSuperAdminOrganizationActivityQuery,
  useGetSuperAdminEmployeesQuery,
  useGetSuperAdminEmployeeDetailsQuery,
  useGetSuperAdminEmployeeStatisticsQuery,
  useGetSuperAdminEmployeeDepartmentsQuery,
  useGetSuperAdminEmployeeMembershipsQuery,
  useGetSuperAdminEmployeeActivityQuery,
  useGetSuperAdminCommunicationsOverviewQuery,
  useGetSuperAdminEmailAnalyticsQuery,
  useGetSuperAdminConversationAnalyticsQuery,
  useGetSuperAdminMeetingAnalyticsQuery,
  useGetSuperAdminNotificationAnalyticsQuery,
  useGetSuperAdminEnquiryAnalyticsQuery,
  useGetSuperAdminCommunicationTrendsQuery,
  useGetSuperAdminOrganizationCommunicationsQuery,
  useGetSuperAdminPlansQuery,
  useGetSuperAdminPlanDetailsQuery,
  useCreateSuperAdminPlanMutation,
  useUpdateSuperAdminPlanMutation,
  useUpdateSuperAdminPlanStatusMutation,
  useGetSuperAdminSubscriptionsQuery,
  useGetSuperAdminSubscriptionDetailsQuery,
  useGetSuperAdminPaymentsQuery,
  useGetSuperAdminPaymentDetailsQuery,
  useGetSuperAdminTransactionsQuery,
  useGetSuperAdminTransactionDetailsQuery,
  useGetSuperAdminRevenueOverviewQuery,
  useGetSuperAdminRevenueTrendsQuery,
  useGetSuperAdminRevenueByPlanQuery,
  useGetSuperAdminPaymentStatsQuery,
  useGetSuperAdminAnalyticsOverviewQuery,
  useGetSuperAdminAnalyticsUserGrowthQuery,
  useGetSuperAdminAnalyticsIndividualVsOrgQuery,
  useGetSuperAdminAnalyticsOrgTrendsQuery,
  useGetSuperAdminAnalyticsEmployeeGrowthQuery,
  useGetSuperAdminAnalyticsEngagementQuery,
  useGetSuperAdminAnalyticsSubscriptionsQuery,
  useGetSuperAdminAnalyticsHistoricalQuery,
  useGetSuperAdminSupportStatsQuery,
  useGetSuperAdminSupportTicketsQuery,
  useGetSuperAdminSupportTicketDetailsQuery,
  useAssignSuperAdminSupportTicketMutation,
  useUpdateSuperAdminSupportTicketStatusMutation,
  useUpdateSuperAdminSupportTicketPriorityMutation,
  useAddSuperAdminSupportTicketNoteMutation,
  useResolveSuperAdminSupportTicketMutation,
  useGetSuperAdminSystemHealthQuery,
  useGetSuperAdminSystemDatabaseQuery,
  useGetSuperAdminSystemServerQuery,
  useGetSuperAdminSystemApiPerformanceQuery,
  useGetSuperAdminSystemErrorsQuery,
  useGetSuperAdminSystemServicesQuery,
  useGetSuperAdminSystemTrendsQuery,
  useGetSuperAdminSecurityOverviewQuery,
  useGetSuperAdminSecurityEventsQuery,
  useGetSuperAdminSecurityEventDetailsQuery,
  useGetSuperAdminSecurityTrendsQuery,
  useGetSuperAdminAuditLogsQuery,
  useGetSuperAdminAuditLogDetailsQuery,
  useGetSuperAdminSettingsQuery,
  useGetSuperAdminSettingsByCategoryQuery,
  useUpdateSuperAdminSettingsMutation,
  useUpdateSuperAdminSettingsByCategoryMutation,
} = superAdminApi;

import React, { useState } from "react";
import { Check, X, RefreshCw } from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import {
  useGetSuperAdminOverviewQuery,
  useGetSuperAdminUsersQuery,
  useUpdateSuperAdminUserStatusMutation,
  useGetSuperAdminOrganizationsQuery,
  useUpdateSuperAdminOrganizationVerificationMutation,
  useGetSuperAdminEmployeesQuery,
  useGetSuperAdminCommunicationsOverviewQuery,
  useGetSuperAdminPlansQuery,
  useUpdateSuperAdminPlanStatusMutation,
  useGetSuperAdminSubscriptionsQuery,
  useGetSuperAdminTransactionsQuery,
  useGetSuperAdminRevenueOverviewQuery,
  useGetSuperAdminAnalyticsOverviewQuery,
  useGetSuperAdminAnalyticsEngagementQuery,
  useGetSuperAdminSupportStatsQuery,
  useGetSuperAdminSupportTicketsQuery,
  useResolveSuperAdminSupportTicketMutation,
  useGetSuperAdminSystemHealthQuery,
  useGetSuperAdminSystemServicesQuery,
  useGetSuperAdminSecurityOverviewQuery,
  useGetSuperAdminSecurityEventsQuery,
  useGetSuperAdminAuditLogsQuery,
  useGetSuperAdminSettingsQuery,
  useUpdateSuperAdminSettingsMutation,
} from "@/management/api/superAdminApi";
import {
  MOCK_USERS,
  MOCK_ORGANIZATIONS,
  MOCK_EMPLOYEES,
  MOCK_SUBSCRIPTIONS,
  MOCK_PLANS,
  MOCK_TICKETS,
  MOCK_SECURITY_EVENTS,
  MOCK_AUDIT_LOGS,
  MOCK_SYSTEM_SERVICES,
  DEFAULT_ADMIN_SETTINGS,
} from "@/data/superAdminMockData";
import {
  StatCard,
  StatusBadge,
  DataTableCard,
  DetailModal,
} from "@/components/admin/AdminUi";

export default function AdminViews({ activeView, onNavigate }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [period, setPeriod] = useState("30d");
  const [search, setSearch] = useState("");
  const [usersPage, setUsersPage] = useState(1);
  const [orgsPage, setOrgsPage] = useState(1);
  const [employeesPage, setEmployeesPage] = useState(1);
  const [statusFeedback, setStatusFeedback] = useState("");
  const [selectedRow, setSelectedRow] = useState(null);
  const [orgs, setOrgs] = useState(MOCK_ORGANIZATIONS);
  const [settings, setSettings] = useState(DEFAULT_ADMIN_SETTINGS);
  const [savedMsg, setSavedMsg] = useState("");

  const {
    data: overviewRes,
    isLoading: overviewLoading,
    isFetching: overviewFetching,
    isError: overviewError,
    error: overviewErrObj,
    refetch: refetchOverview,
  } = useGetSuperAdminOverviewQuery(period, {
    skip: activeView !== "overview",
  });

  const userQueryParams = {
    page: usersPage,
    limit: 20,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(activeView === "users-individual" ? { accountType: "INDIVIDUAL" } : {}),
    ...(activeView === "users-suspended" ? { status: "SUSPENDED" } : {}),
  };

  const {
    data: usersRes,
    isLoading: usersLoading,
    isFetching: usersFetching,
    isError: usersError,
    error: usersErrObj,
    refetch: refetchUsers,
  } = useGetSuperAdminUsersQuery(userQueryParams, {
    skip: !activeView.startsWith("users"),
  });

  const [updateUserStatus, { isLoading: isUpdatingUserStatus }] =
    useUpdateSuperAdminUserStatusMutation();

  const orgQueryParams = {
    page: orgsPage,
    limit: 20,
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const {
    data: orgsRes,
    isLoading: orgsLoading,
    isFetching: orgsFetching,
    isError: orgsError,
    error: orgsErrObj,
    refetch: refetchOrgs,
  } = useGetSuperAdminOrganizationsQuery(orgQueryParams, {
    skip: !activeView.startsWith("orgs"),
  });

  const [updateOrgVerificationApi, { isLoading: isUpdatingOrgVerification }] =
    useUpdateSuperAdminOrganizationVerificationMutation();

  const employeeQueryParams = {
    page: employeesPage,
    limit: 20,
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const {
    data: employeesRes,
    isLoading: employeesLoading,
    isFetching: employeesFetching,
    isError: employeesError,
    error: employeesErrObj,
    refetch: refetchEmployees,
  } = useGetSuperAdminEmployeesQuery(employeeQueryParams, {
    skip: activeView !== "employees",
  });

  const {
    data: commsRes,
    isLoading: commsLoading,
    isError: commsError,
    error: commsErrObj,
    refetch: refetchComms,
  } = useGetSuperAdminCommunicationsOverviewQuery(undefined, {
    skip: activeView !== "communications",
  });

  const isBillingView = activeView.startsWith("billing");
  const { data: plansRes, isLoading: plansLoading, isError: plansError, refetch: refetchPlans } =
    useGetSuperAdminPlansQuery(undefined, { skip: activeView !== "billing-plans" });
  const [togglePlanStatus, { isLoading: isTogglingPlan }] =
    useUpdateSuperAdminPlanStatusMutation();
  const { data: subsRes, isLoading: subsLoading, isError: subsError, refetch: refetchSubs } =
    useGetSuperAdminSubscriptionsQuery(undefined, { skip: !isBillingView || activeView === "billing-plans" });
  const { data: txnsRes, isLoading: txnsLoading } =
    useGetSuperAdminTransactionsQuery(undefined, { skip: activeView !== "billing-transactions" && activeView !== "billing-payments" });
  const { data: revRes } =
    useGetSuperAdminRevenueOverviewQuery(undefined, { skip: !isBillingView });

  const { data: analyticsRes, isLoading: analyticsLoading, isError: analyticsError, refetch: refetchAnalytics } =
    useGetSuperAdminAnalyticsOverviewQuery(period, { skip: activeView !== "analytics" });
  const { data: engagementRes } =
    useGetSuperAdminAnalyticsEngagementQuery(period, { skip: activeView !== "analytics" });

  const { data: supportStatsRes } =
    useGetSuperAdminSupportStatsQuery(undefined, { skip: activeView !== "support" });
  const { data: ticketsRes, isLoading: ticketsLoading, isError: ticketsError, refetch: refetchTickets } =
    useGetSuperAdminSupportTicketsQuery(
      { ...(search.trim() ? { search: search.trim() } : {}) },
      { skip: activeView !== "support" }
    );
  const [resolveTicket, { isLoading: isResolvingTicket }] =
    useResolveSuperAdminSupportTicketMutation();

  const { data: sysHealthRes, isLoading: sysLoading, isError: sysError, refetch: refetchSys } =
    useGetSuperAdminSystemHealthQuery(undefined, { skip: !activeView.startsWith("system") });
  const { data: sysServicesRes } =
    useGetSuperAdminSystemServicesQuery(undefined, { skip: !activeView.startsWith("system") });

  const isSecurityView = activeView.startsWith("security");
  const { data: secOverviewRes } =
    useGetSuperAdminSecurityOverviewQuery(undefined, { skip: !isSecurityView });
  const { data: secEventsRes, isLoading: secEventsLoading, isError: secEventsError, refetch: refetchSecEvents } =
    useGetSuperAdminSecurityEventsQuery(
      {
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(activeView === "security-failed" ? { severity: "HIGH" } : {}),
      },
      { skip: !isSecurityView || activeView === "security-audit" }
    );
  const { data: auditRes, isLoading: auditLoading, isError: auditError, refetch: refetchAudit } =
    useGetSuperAdminAuditLogsQuery(
      { ...(search.trim() ? { search: search.trim() } : {}) },
      { skip: activeView !== "security-audit" }
    );

  const { data: settingsRes, isLoading: settingsLoading, isError: settingsError, refetch: refetchSettings } =
    useGetSuperAdminSettingsQuery(undefined, { skip: activeView !== "settings" });
  const [saveSettingsMutation, { isLoading: isSavingSettings }] =
    useUpdateSuperAdminSettingsMutation();

  const q = search.trim().toLowerCase();

  const updateOrgVerification = (id, verification) => {
    setOrgs((prev) =>
      prev.map((o) => (o.id === id ? { ...o, verification } : o))
    );
  };

  // 1. Overview Dashboard
  if (activeView === "overview") {
    const overview = overviewRes?.data;
    const users = overview?.users;
    const orgStats = overview?.organizations;
    const subs = overview?.subscriptions;
    const revenue = overview?.revenue;
    const growth = overview?.growth;
    const recentActivities = overview?.recentActivities || [];
    const serviceHealth = overview?.serviceHealth;

    const fmtNum = (n) =>
      typeof n === "number" ? n.toLocaleString() : "0";
    const fmtCurrency = (n) =>
      typeof n === "number"
        ? `₹${n.toLocaleString()}`
        : "N/A";
    const fmtTime = (ts) => {
      if (!ts) return "";
      const d = new Date(ts);
      return Number.isNaN(d.getTime()) ? "" : d.toLocaleString();
    };

    const userGrowth = growth?.userRegistrations || [];
    const orgGrowth = growth?.organizationRegistrations || [];
    const revGrowth = growth?.revenueGrowth || [];
    const maxUserCount = Math.max(...userGrowth.map((s) => s.count), 1);
    const maxOrgCount = Math.max(...orgGrowth.map((s) => s.count), 1);
    const maxRevAmt = Math.max(...revGrowth.map((s) => s.amount), 1);

    const kpiCards = [
      { label: "Total users", value: fmtNum(users?.total), delta: `${fmtNum(users?.newRegistrations)} new in ${period}` },
      { label: "Individual users", value: fmtNum(users?.individual), delta: `${fmtNum(users?.organizationOwners)} org owners` },
      { label: "Organizations", value: fmtNum(orgStats?.total), delta: `${fmtNum(orgStats?.newRegistrations)} new in ${period}` },
      { label: "Employees", value: fmtNum(users?.employees), delta: `${fmtNum(orgStats?.verified)} verified orgs` },
      { label: "Active users", value: fmtNum(users?.active), delta: "Currently active accounts" },
      { label: "Inactive users", value: fmtNum(users?.inactive), delta: "Currently inactive accounts" },
      {
        label: "Total revenue",
        value: revenue?.available ? fmtCurrency(revenue.totalRevenue) : "N/A",
        delta: revenue?.available
          ? `${fmtNum(revenue.successfulPayments)} successful payments`
          : revenue?.message || "No payment records",
      },
      { label: "Active subscriptions", value: fmtNum(subs?.active), delta: `${fmtNum(subs?.trial)} on trial` },
    ];

    const healthItems = [
      { label: "Backend API status", status: serviceHealth?.api || "UNAVAILABLE" },
      { label: "Database connectivity", status: serviceHealth?.database || "UNAVAILABLE" },
      { label: "Email delivery status", status: serviceHealth?.email || "UNAVAILABLE" },
      { label: "Cloud storage", status: serviceHealth?.storage || "UNAVAILABLE" },
      { label: "Payment service", status: serviceHealth?.payment || "UNAVAILABLE" },
    ];

    const linePoints = (arr, maxVal, key) => {
      if (!arr.length) return "";
      return arr
        .map((d, i) => {
          const x = arr.length === 1 ? 150 : (i / (arr.length - 1)) * 300;
          const y = 110 - (d[key] / maxVal) * 90;
          return `${x},${y}`;
        })
        .join(" ");
    };

    const totalUsersForBar = Math.max(users?.total || 0, 1);
    const activePct = ((users?.active || 0) / totalUsersForBar) * 100;
    const inactivePct = ((users?.inactive || 0) / totalUsersForBar) * 100;
    const plansList = subs?.byPlan || [];
    const totalPlansCount = Math.max(
      plansList.reduce((acc, p) => acc + (p.count || 0), 0),
      1
    );

    const periodLabels = [
      { id: "7d", label: "7 days" },
      { id: "30d", label: "30 days" },
      { id: "90d", label: "90 days" },
      { id: "12m", label: "12 months" },
    ];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">Overview</h1>
            <p className="text-[13px] text-[#71717A]">
              Platform-wide status across individuals, organizations, revenue and security.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {periodLabels.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  period === p.id
                    ? isDark
                      ? "border-[#F5F5F5] bg-[#F5F5F5] text-[#080808]"
                      : "border-[#111111] bg-[#111111] text-white"
                    : isDark
                      ? "border-[#27272A] bg-[#111111] text-[#A1A1AA]"
                      : "border-[#E5E5E9] bg-white text-[#52525B]"
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => refetchOverview()}
              disabled={overviewFetching}
              aria-label="Refresh overview"
              className={`rounded-lg border p-1.5 transition-colors disabled:opacity-50 ${
                isDark
                  ? "border-[#27272A] bg-[#111111] text-[#A1A1AA] hover:text-[#F5F5F5]"
                  : "border-[#E5E5E9] bg-white text-[#52525B] hover:text-[#111111]"
              }`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${overviewFetching ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {overviewLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className={`h-28 animate-pulse rounded-2xl border ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              />
            ))}
          </div>
        )}

        {!overviewLoading && overviewError && (
          <div
            className={`rounded-2xl border p-6 text-center ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <p className="text-[14px] font-semibold">Failed to load overview data</p>
            <p className="mt-1 text-[12.5px] text-[#71717A]">
              {overviewErrObj?.data?.message || "Please check your connection or permissions and try again."}
            </p>
            <button
              type="button"
              onClick={() => refetchOverview()}
              className={`mt-4 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-[12.5px] font-medium ${
                isDark
                  ? "border-[#27272A] bg-[#161618] text-[#F5F5F5] hover:bg-[#1F1F23]"
                  : "border-[#E5E5E9] bg-[#F4F4F5] text-[#111111] hover:bg-[#E5E5E9]"
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {!overviewLoading && !overviewError && overview && (
          <>
            {/* 8 KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {kpiCards.map((s) => (
                <StatCard key={s.label} {...s} />
              ))}
            </div>

            {/* Row 1 Charts: Overall User Growth + Individual vs Org Growth */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              >
                <h3 className="text-[14px] font-semibold">User registrations</h3>
                <p className="text-[11.5px] text-[#71717A]">New accounts ({period})</p>
                {userGrowth.length === 0 ? (
                  <p className="mt-10 text-center text-[12px] text-[#71717A]">No registration data for this period.</p>
                ) : (
                  <svg viewBox="0 0 300 120" className="mt-4 h-36 w-full overflow-visible">
                    <polyline
                      fill="none"
                      stroke={isDark ? "#F5F5F5" : "#111111"}
                      strokeWidth="2"
                      points={linePoints(userGrowth, maxUserCount, "count")}
                    />
                  </svg>
                )}
              </div>

              <div
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[14px] font-semibold">User vs organization registrations</h3>
                    <p className="text-[11.5px] text-[#71717A]">New accounts per day ({period})</p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[#71717A]">
                    <span className="flex items-center gap-1">
                      <span className={`inline-block h-2 w-2 rounded-xs ${isDark ? "bg-white" : "bg-black"}`} />
                      Users
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-2 w-2 rounded-xs bg-zinc-500" />
                      Orgs
                    </span>
                  </div>
                </div>
                {userGrowth.length === 0 && orgGrowth.length === 0 ? (
                  <p className="mt-10 text-center text-[12px] text-[#71717A]">No growth data for this period.</p>
                ) : (
                  <svg viewBox="0 0 300 120" className="mt-4 h-36 w-full overflow-visible">
                    {userGrowth.length > 0 && (
                      <polyline
                        fill="none"
                        stroke={isDark ? "#F5F5F5" : "#111111"}
                        strokeWidth="2"
                        points={linePoints(userGrowth, maxUserCount, "count")}
                      />
                    )}
                    {orgGrowth.length > 0 && (
                      <polyline
                        fill="none"
                        stroke="#71717A"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                        points={linePoints(orgGrowth, maxOrgCount, "count")}
                      />
                    )}
                  </svg>
                )}
              </div>
            </div>

            {/* Row 2 Charts: Revenue Growth + Organization Registration Trends */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              >
                <h3 className="text-[14px] font-semibold">Revenue growth</h3>
                <p className="text-[11.5px] text-[#71717A]">Collected from successful payments ({period})</p>
                {!revenue?.available || revGrowth.length === 0 ? (
                  <p className="mt-10 text-center text-[12px] text-[#71717A]">
                    {revenue?.message || "No payment revenue data for this period."}
                  </p>
                ) : (
                  <div className="mt-6 flex h-36 items-end gap-2">
                    {revGrowth.map((bar, idx) => (
                      <div key={bar.date} className="flex flex-1 flex-col items-center gap-2">
                        <div
                          className={`w-full rounded-t-md transition-all ${
                            idx === revGrowth.length - 1
                              ? isDark
                                ? "bg-[#F5F5F5]"
                                : "bg-[#111111]"
                              : isDark
                                ? "bg-zinc-600"
                                : "bg-zinc-400"
                          }`}
                          style={{ height: `${Math.max(12, Math.round((bar.amount / maxRevAmt) * 116))}px` }}
                          title={`${bar.date}: ${fmtCurrency(bar.amount)}`}
                        />
                        <span className="text-[10px] text-[#71717A]">{bar.date.slice(5)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              >
                <h3 className="text-[14px] font-semibold">Organization registration trends</h3>
                <p className="text-[11.5px] text-[#71717A]">New organizations ({period})</p>
                {orgGrowth.length === 0 ? (
                  <p className="mt-10 text-center text-[12px] text-[#71717A]">No organization registrations for this period.</p>
                ) : (
                  <div className="mt-6 flex h-36 items-end gap-2">
                    {orgGrowth.map((bar, idx) => (
                      <div key={bar.date} className="flex flex-1 flex-col items-center gap-2">
                        <div
                          className={`w-full rounded-t-md transition-all ${
                            idx === orgGrowth.length - 1
                              ? isDark
                                ? "bg-[#F5F5F5]"
                                : "bg-[#111111]"
                              : isDark
                                ? "bg-zinc-600"
                                : "bg-zinc-400"
                          }`}
                          style={{ height: `${Math.max(12, Math.round((bar.count / maxOrgCount) * 116))}px` }}
                          title={`${bar.date}: ${bar.count}`}
                        />
                        <span className="text-[10px] text-[#71717A]">{bar.date.slice(5)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Row 3 Charts: Subscription Distribution + Active vs Inactive + Org Verification Summary */}
            <div className="grid gap-4 lg:grid-cols-3">
              <div
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              >
                <h3 className="text-[14px] font-semibold">Subscription distribution</h3>
                <p className="text-[11.5px] text-[#71717A]">{fmtNum(subs?.total)} total subscriptions</p>
                {plansList.length === 0 ? (
                  <p className="mt-6 text-[12px] text-[#71717A]">No subscriptions recorded yet.</p>
                ) : (
                  <div className="mt-5 space-y-2.5 text-[12.5px]">
                    {plansList.map((p) => {
                      const pct = Math.round(((p.count || 0) / totalPlansCount) * 100);
                      return (
                        <div key={p.plan} className="flex items-center justify-between gap-4">
                          <span className="capitalize text-[#71717A]">{p.plan}</span>
                          <span className="font-medium">
                            {fmtNum(p.count)} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              >
                <h3 className="text-[14px] font-semibold">Active vs inactive users</h3>
                <p className="text-[11.5px] text-[#71717A]">Account status breakdown</p>
                <div className={`mt-5 h-2.5 w-full overflow-hidden rounded-full ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`}>
                  <div
                    className={`h-full rounded-full ${isDark ? "bg-[#F5F5F5]" : "bg-[#111111]"}`}
                    style={{ width: `${activePct.toFixed(1)}%` }}
                  />
                </div>
                <div className="mt-4 space-y-2 text-[12.5px]">
                  <div className="flex justify-between">
                    <span className="text-[#71717A]">Active</span>
                    <span className="font-medium">{fmtNum(users?.active)} · {activePct.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#71717A]">Inactive</span>
                    <span className="font-medium">{fmtNum(users?.inactive)} · {inactivePct.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              <div
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              >
                <h3 className="text-[14px] font-semibold">Organization verification</h3>
                <p className="text-[11.5px] text-[#71717A]">Current verification status</p>
                <div className="mt-5 space-y-2 text-[12.5px]">
                  <div className="flex justify-between"><span className="text-[#71717A]">Verified</span><span className="font-medium">{fmtNum(orgStats?.verified)}</span></div>
                  <div className="flex justify-between"><span className="text-[#71717A]">Pending</span><span className="font-medium">{fmtNum(orgStats?.pendingVerification)}</span></div>
                  <div className="flex justify-between"><span className="text-[#71717A]">Rejected</span><span className="font-medium">{fmtNum(orgStats?.rejected)}</span></div>
                </div>
              </div>
            </div>

            {/* Row 4: Recent Activity + Platform Health */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold">Recent activity</h3>
                  <button
                    type="button"
                    onClick={() => onNavigate?.("security-audit")}
                    className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-medium ${
                      isDark ? "border-[#27272A] bg-[#161618] hover:bg-[#1F1F23]" : "border-[#E5E5E9] bg-[#FAFAFA] hover:bg-[#F4F4F5]"
                    }`}
                  >
                    View audit logs
                  </button>
                </div>
                {recentActivities.length === 0 ? (
                  <p className="py-6 text-center text-[12px] text-[#71717A]">No recent platform activity.</p>
                ) : (
                  <div className="space-y-2.5">
                    {recentActivities.map((item, idx) => (
                      <div
                        key={`${item.type}-${idx}`}
                        className={`flex items-start justify-between gap-2 border-b pb-2.5 text-[12.5px] last:border-0 ${
                          isDark ? "border-[#27272A]" : "border-[#E5E5E9]"
                        }`}
                      >
                        <div>
                          <p className="font-medium leading-snug">{item.title}</p>
                          <p className="mt-0.5 text-[11px] text-[#71717A]">
                            {item.type}{item.status ? ` · ${item.status}` : ""}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-[#71717A]">{fmtTime(item.timestamp)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                className={`rounded-2xl border p-5 ${
                  isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold">Platform health</h3>
                  <StatusBadge status={serviceHealth?.api || "UNAVAILABLE"} />
                </div>
                <div className="divide-y divide-current/5">
                  {healthItems.map((item) => (
                    <div key={item.label} className="flex items-center justify-between py-2.5 text-[12.5px]">
                      <span className={isDark ? "text-[#A1A1AA]" : "text-[#52525B]"}>{item.label}</span>
                      <StatusBadge status={item.status} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // 2. User Management
  if (activeView.startsWith("users")) {
    let title = "All Users";
    if (activeView === "users-individual") {
      title = "Individual Users";
    } else if (activeView === "users-suspended") {
      title = "Suspended Accounts";
    } else if (activeView === "users-activity") {
      title = "User Activity";
    }

    const rawUsers = usersRes?.data?.users || [];
    const pagination = usersRes?.data?.pagination;

    const rows = rawUsers.map((u) => ({
      id: u.id,
      name: u.name || "—",
      email: u.email || "—",
      accountType: u.accountType || "—",
      role: Array.isArray(u.roles) && u.roles.length ? u.roles.join(", ") : "INDIVIDUAL",
      org:
        Array.isArray(u.memberships) && u.memberships.length
          ? u.memberships.map((m) => m.organizationName || m.organization || "").filter(Boolean).join(", ") || "—"
          : "—",
      status: u.status || "ACTIVE",
      lastLogin: u.lastLoginAt
        ? new Date(u.lastLoginAt).toLocaleString()
        : "Never",
    }));

    const handleToggleUserStatus = async (row) => {
      if (!row?.id || isUpdatingUserStatus) return;
      const nextStatus = row.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
      setStatusFeedback("");
      try {
        await updateUserStatus({
          userId: row.id,
          status: nextStatus,
          reason:
            nextStatus === "SUSPENDED"
              ? "Suspended by Super Admin"
              : "Reactivated by Super Admin",
        }).unwrap();
        setStatusFeedback(`Updated ${row.name} to ${nextStatus}.`);
        setSelectedRow((prev) =>
          prev && prev.id === row.id ? { ...prev, status: nextStatus } : prev
        );
      } catch (err) {
        setStatusFeedback(
          err?.data?.message || "Failed to update user status."
        );
      }
    };

    return (
      <div className="space-y-4">
        {statusFeedback && (
          <div
            className={`rounded-xl border px-4 py-2 text-[12.5px] ${
              isDark
                ? "border-[#27272A] bg-[#111111] text-[#F5F5F5]"
                : "border-[#E5E5E9] bg-white text-[#111111]"
            }`}
          >
            {statusFeedback}
          </div>
        )}

        {usersLoading ? (
          <div
            className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            Loading users...
          </div>
        ) : usersError ? (
          <div
            className={`rounded-2xl border p-6 text-center ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <p className="text-[14px] font-semibold">Failed to load users</p>
            <p className="mt-1 text-[12.5px] text-[#71717A]">
              {usersErrObj?.data?.message || "Please try again."}
            </p>
            <button
              type="button"
              onClick={() => refetchUsers()}
              className={`mt-4 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-[12.5px] font-medium ${
                isDark
                  ? "border-[#27272A] bg-[#161618] text-[#F5F5F5]"
                  : "border-[#E5E5E9] bg-[#F4F4F5] text-[#111111]"
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <>
            <DataTableCard
              title={`${title}${usersFetching ? " (updating...)" : ""}`}
              search={search}
              onSearchChange={(val) => {
                setSearch(val);
                setUsersPage(1);
              }}
              searchPlaceholder="Search users..."
              csvFilename={`${activeView}.csv`}
              rows={rows}
              onRowClick={(r) => setSelectedRow(r)}
              columns={[
                { key: "name", label: "Name" },
                { key: "email", label: "Email" },
                { key: "accountType", label: "Account Type" },
                { key: "role", label: "Role" },
                { key: "org", label: "Organization" },
                {
                  key: "status",
                  label: "Status",
                  render: (r) => <StatusBadge status={r.status} />,
                },
                { key: "lastLogin", label: "Last Login" },
                {
                  key: "actions",
                  label: "Action",
                  render: (r) => (
                    <button
                      type="button"
                      disabled={isUpdatingUserStatus}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleUserStatus(r);
                      }}
                      className={`rounded-md border px-2.5 py-1 text-[11.5px] font-medium disabled:opacity-50 ${
                        isDark
                          ? "border-[#27272A] bg-[#161618] hover:bg-[#1F1F23]"
                          : "border-[#E5E5E9] bg-[#FAFAFA] hover:bg-[#F4F4F5]"
                      }`}
                    >
                      {r.status === "ACTIVE" ? "Suspend" : "Activate"}
                    </button>
                  ),
                },
              ]}
            />

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between text-[12px] text-[#71717A]">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                    className={`rounded-lg border px-3 py-1.5 disabled:opacity-40 ${
                      isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                    }`}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setUsersPage((p) => p + 1)}
                    className={`rounded-lg border px-3 py-1.5 disabled:opacity-40 ${
                      isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                    }`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <DetailModal
          title="User Details"
          data={selectedRow}
          onClose={() => setSelectedRow(null)}
        />
      </div>
    );
  }

  // 3. Organization Management
  if (activeView.startsWith("orgs")) {
    let title = "All Organizations";
    if (activeView === "orgs-verification") {
      title = "Organization Verification";
    } else if (activeView === "orgs-activity") {
      title = "Organization Activity";
    } else if (activeView === "orgs-performance") {
      title = "Organization Performance";
    }

    const rawOrgs = orgsRes?.data?.organizations || orgsRes?.data?.items || [];
    const orgPagination = orgsRes?.data?.pagination;

    const rows = rawOrgs.map((o) => ({
      id: o.id || o._id,
      name: o.name || "—",
      owner: o.owner?.name || o.owner?.email || "—",
      members: o.totalMembers ?? o.membersCount ?? 0,
      plan: o.subscription?.plan || o.plan || "free",
      emailStatus: o.owner?.emailVerifiedAt ? "VERIFIED" : "PENDING",
      status: (o.status || "active").toUpperCase(),
      verification: (o.verificationStatus || "PENDING").toUpperCase(),
    }));

    const handleVerifyOrg = async (id, nextStatus) => {
      if (!id || isUpdatingOrgVerification) return;
      setStatusFeedback("");
      try {
        await updateOrgVerificationApi({
          organizationId: id,
          status: nextStatus,
          ...(nextStatus === "REJECTED"
            ? { rejectionReason: "Rejected by Super Admin" }
            : {}),
        }).unwrap();
        setStatusFeedback(`Organization verification updated to ${nextStatus}.`);
      } catch (err) {
        setStatusFeedback(
          err?.data?.message || "Failed to update organization verification."
        );
      }
    };

    return (
      <div className="space-y-4">
        {statusFeedback && (
          <div
            className={`rounded-xl border px-4 py-2 text-[12.5px] ${
              isDark
                ? "border-[#27272A] bg-[#111111] text-[#F5F5F5]"
                : "border-[#E5E5E9] bg-white text-[#111111]"
            }`}
          >
            {statusFeedback}
          </div>
        )}

        {orgsLoading ? (
          <div
            className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            Loading organizations...
          </div>
        ) : orgsError ? (
          <div
            className={`rounded-2xl border p-6 text-center ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <p className="text-[14px] font-semibold">Failed to load organizations</p>
            <p className="mt-1 text-[12.5px] text-[#71717A]">
              {orgsErrObj?.data?.message || "Please try again."}
            </p>
            <button
              type="button"
              onClick={() => refetchOrgs()}
              className={`mt-4 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-[12.5px] font-medium ${
                isDark
                  ? "border-[#27272A] bg-[#161618] text-[#F5F5F5]"
                  : "border-[#E5E5E9] bg-[#F4F4F5] text-[#111111]"
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <>
            <DataTableCard
              title={`${title}${orgsFetching ? " (updating...)" : ""}`}
              search={search}
              onSearchChange={(val) => {
                setSearch(val);
                setOrgsPage(1);
              }}
              searchPlaceholder="Search organizations..."
              csvFilename={`${activeView}.csv`}
              rows={rows}
              onRowClick={(r) => setSelectedRow(r)}
              columns={[
                { key: "name", label: "Organization" },
                { key: "owner", label: "Owner" },
                { key: "members", label: "Members" },
                { key: "plan", label: "Plan" },
                {
                  key: "status",
                  label: "Status",
                  render: (r) => <StatusBadge status={r.status} />,
                },
                {
                  key: "emailStatus",
                  label: "Email Verification",
                  render: (r) => <StatusBadge status={r.emailStatus} />,
                },
                {
                  key: "verification",
                  label: "Admin Approval",
                  render: (r) => <StatusBadge status={r.verification} />,
                },
                ...(activeView === "orgs-verification"
                  ? [
                      {
                        key: "actions",
                        label: "Actions",
                        render: (r) => {
                          if (
                            r.verification === "VERIFIED" ||
                            r.verification === "REJECTED"
                          ) {
                            return <StatusBadge status={r.verification} />;
                          }
                          return (
                            <div
                              className="flex gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                disabled={
                                  isUpdatingOrgVerification ||
                                  r.emailStatus !== "VERIFIED"
                                }
                                title={
                                  r.emailStatus !== "VERIFIED"
                                    ? "Owner email must be verified before approval"
                                    : "Approve organization"
                                }
                                onClick={() => handleVerifyOrg(r.id, "VERIFIED")}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Check className="h-3 w-3" />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={isUpdatingOrgVerification}
                                onClick={() => handleVerifyOrg(r.id, "REJECTED")}
                                className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-red-700 disabled:opacity-50"
                              >
                                <X className="h-3 w-3" />
                                Reject
                              </button>
                            </div>
                          );
                        },
                      },
                    ]
                  : []),
              ]}
            />

            {orgPagination && orgPagination.totalPages > 1 && (
              <div className="flex items-center justify-between text-[12px] text-[#71717A]">
                <span>
                  Page {orgPagination.page} of {orgPagination.totalPages} ({orgPagination.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!orgPagination.hasPrevPage}
                    onClick={() => setOrgsPage((p) => Math.max(1, p - 1))}
                    className={`rounded-lg border px-3 py-1.5 disabled:opacity-40 ${
                      isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                    }`}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!orgPagination.hasNextPage}
                    onClick={() => setOrgsPage((p) => p + 1)}
                    className={`rounded-lg border px-3 py-1.5 disabled:opacity-40 ${
                      isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                    }`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <DetailModal
          title="Organization Details"
          data={selectedRow}
          onClose={() => setSelectedRow(null)}
        />
      </div>
    );
  }

  // 4. Employee Monitoring
  if (activeView === "employees") {
    const rawEmployees =
      employeesRes?.data?.employees || employeesRes?.data?.items || [];
    const empPagination = employeesRes?.data?.pagination;

    const rows = rawEmployees.map((e) => ({
      id: e.userId || e.id || e._id,
      name: e.name || e.user?.name || "—",
      email: e.email || e.user?.email || "—",
      org:
        e.organizationName ||
        e.organization?.name ||
        (Array.isArray(e.memberships)
          ? e.memberships.map((m) => m.organizationName || m.organization?.name).filter(Boolean).join(", ")
          : "") ||
        "—",
      dept: e.department || e.departmentName || "—",
      role: e.role || e.roleName || "EMPLOYEE",
      status: (e.membershipStatus || e.status || "ACTIVE").toUpperCase(),
      joined: e.joinedAt || e.createdAt
        ? new Date(e.joinedAt || e.createdAt).toLocaleDateString()
        : "—",
    }));

    return (
      <div className="space-y-4">
        {employeesLoading ? (
          <div
            className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            Loading employees...
          </div>
        ) : employeesError ? (
          <div
            className={`rounded-2xl border p-6 text-center ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <p className="text-[14px] font-semibold">Failed to load employees</p>
            <p className="mt-1 text-[12.5px] text-[#71717A]">
              {employeesErrObj?.data?.message || "Please try again."}
            </p>
            <button
              type="button"
              onClick={() => refetchEmployees()}
              className={`mt-4 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-[12.5px] font-medium ${
                isDark
                  ? "border-[#27272A] bg-[#161618] text-[#F5F5F5]"
                  : "border-[#E5E5E9] bg-[#F4F4F5] text-[#111111]"
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <>
            <DataTableCard
              title={`Employee Monitoring${employeesFetching ? " (updating...)" : ""}`}
              search={search}
              onSearchChange={(val) => {
                setSearch(val);
                setEmployeesPage(1);
              }}
              searchPlaceholder="Search employees..."
              csvFilename="employees.csv"
              rows={rows}
              onRowClick={(r) => setSelectedRow(r)}
              columns={[
                { key: "name", label: "Name" },
                { key: "email", label: "Email" },
                { key: "org", label: "Organization" },
                { key: "dept", label: "Department" },
                { key: "role", label: "Role" },
                {
                  key: "status",
                  label: "Status",
                  render: (r) => <StatusBadge status={r.status} />,
                },
                { key: "joined", label: "Joined" },
              ]}
            />

            {empPagination && empPagination.totalPages > 1 && (
              <div className="flex items-center justify-between text-[12px] text-[#71717A]">
                <span>
                  Page {empPagination.page} of {empPagination.totalPages} ({empPagination.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!empPagination.hasPrevPage}
                    onClick={() => setEmployeesPage((p) => Math.max(1, p - 1))}
                    className={`rounded-lg border px-3 py-1.5 disabled:opacity-40 ${
                      isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                    }`}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!empPagination.hasNextPage}
                    onClick={() => setEmployeesPage((p) => p + 1)}
                    className={`rounded-lg border px-3 py-1.5 disabled:opacity-40 ${
                      isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
                    }`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <DetailModal
          title="Employee Details"
          data={selectedRow}
          onClose={() => setSelectedRow(null)}
        />
      </div>
    );
  }

  // 5. Communications
  if (activeView === "communications") {
    const c = commsRes?.data || {};
    const fmt = (v) => (typeof v === "number" ? v.toLocaleString() : "0");

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">Communications Monitoring</h1>
            <p className="text-[13px] text-[#71717A]">
              Aggregate operational metadata only. Private message bodies and email contents are never exposed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetchComms()}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {commsLoading ? (
          <div
            className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            Loading communication analytics...
          </div>
        ) : commsError ? (
          <div
            className={`rounded-2xl border p-6 text-center ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <p className="text-[14px] font-semibold">Failed to load communication analytics</p>
            <p className="mt-1 text-[12.5px] text-[#71717A]">
              {commsErrObj?.data?.message || "Please try again."}
            </p>
            <button
              type="button"
              onClick={() => refetchComms()}
              className={`mt-4 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-[12.5px] font-medium ${
                isDark
                  ? "border-[#27272A] bg-[#161618] text-[#F5F5F5]"
                  : "border-[#E5E5E9] bg-[#F4F4F5] text-[#111111]"
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Emails Tracked"
              value={fmt(c.emails?.total ?? c.totalEmails ?? 0)}
              delta="Metadata count only"
            />
            <StatCard
              label="Conversations"
              value={fmt(c.conversations?.total ?? c.totalConversations ?? 0)}
              delta="Metadata count only"
            />
            <StatCard
              label="Meetings"
              value={fmt(c.meetings?.total ?? c.totalMeetings ?? 0)}
              delta="Platform total"
            />
            <StatCard
              label="Notifications"
              value={fmt(c.notifications?.total ?? c.totalNotifications ?? 0)}
              delta="Platform total"
            />
          </div>
        )}
      </div>
    );
  }

  // 6. Subscription & Revenue
  if (activeView.startsWith("billing")) {
    const rev = revRes?.data;
    const revHeader = rev && (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Revenue" value={`₹${(rev.totalRevenue || 0).toLocaleString()}`} delta={`${rev.totalSuccessfulPayments || 0} successful payments`} />
        <StatCard label="Monthly Revenue" value={`₹${(rev.monthlyRevenue || 0).toLocaleString()}`} delta="Current month" />
        <StatCard label="Yearly Revenue" value={`₹${(rev.yearlyRevenue || 0).toLocaleString()}`} delta="Current year" />
        <StatCard label="Active Subscriptions" value={String(rev.activeSubscriptions || 0)} delta="Live count" />
      </div>
    );

    if (activeView === "billing-plans") {
      const plans = plansRes?.data || [];
      if (plansLoading) {
        return <div className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>Loading plans...</div>;
      }
      if (plansError) {
        return <div className={`rounded-2xl border p-6 text-center ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}><p className="text-[14px] font-semibold">Failed to load plans</p><button type="button" onClick={() => refetchPlans()} className="mt-3 rounded-lg border px-4 py-1.5 text-[12px]">Retry</button></div>;
      }
      return (
        <div className="space-y-4">
          {revHeader}
          <div className="grid gap-4 md:grid-cols-3">
            {plans.length === 0 ? (
              <p className="text-[13px] text-[#71717A]">No subscription plans configured yet.</p>
            ) : (
              plans.map((plan) => (
                <div
                  key={plan._id}
                  className={`rounded-2xl border p-6 ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[16px] font-semibold capitalize">{plan.name}</h3>
                    <StatusBadge status={plan.isActive ? "ACTIVE" : "INACTIVE"} />
                  </div>
                  <p className="mt-2 text-[26px] font-semibold">
                    {plan.price?.currency || "INR"} {(plan.price?.amount ?? 0).toLocaleString()}
                    <span className="ml-1 text-[12px] font-normal text-[#71717A]">/{plan.billingInterval}</span>
                  </p>
                  <ul className="mt-4 space-y-2 text-[13px] text-[#71717A]">
                    <li>Users: {plan.limits?.users ?? "—"}</li>
                    <li>Contacts: {plan.limits?.contacts ?? "—"}</li>
                    <li>AI Requests: {plan.limits?.aiRequests ?? "—"}</li>
                    <li>Active Subscribers: {plan.activeSubscribers ?? 0}</li>
                  </ul>
                  <button
                    type="button"
                    disabled={isTogglingPlan}
                    onClick={() => togglePlanStatus({ planId: plan._id, isActive: !plan.isActive })}
                    className={`mt-4 w-full rounded-lg border py-1.5 text-[12px] font-medium disabled:opacity-50 ${isDark ? "border-[#27272A] bg-[#161618]" : "border-[#E5E5E9] bg-[#F4F4F5]"}`}
                  >
                    {plan.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (activeView === "billing-transactions" || activeView === "billing-payments") {
      const txns = (txnsRes?.data?.items || []).map((t) => ({
        id: t.transactionId || t._id,
        org: t.organization?.name || t.user?.fullName || "—",
        provider: t.paymentProvider || "—",
        method: t.paymentMethod || "—",
        amount: `${t.currency || "INR"} ${(t.amount ?? 0).toLocaleString()}`,
        status: t.status || "PENDING",
        date: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "—",
      }));
      return (
        <div className="space-y-4">
          {revHeader}
          {txnsLoading ? (
            <div className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>Loading transactions...</div>
          ) : (
            <DataTableCard
              title="Payments & Transactions"
              csvFilename={`${activeView}.csv`}
              rows={txns}
              columns={[
                { key: "id", label: "Transaction ID" },
                { key: "org", label: "Subscriber" },
                { key: "provider", label: "Provider" },
                { key: "method", label: "Method" },
                { key: "amount", label: "Amount" },
                { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
                { key: "date", label: "Date" },
              ]}
            />
          )}
        </div>
      );
    }

    const subs = (subsRes?.data?.items || []).map((s) => ({
      id: s._id,
      org: s.organization?.name || s.user?.fullName || "—",
      plan: s.plan?.name || "—",
      interval: s.billingInterval || "—",
      amount: s.plan?.price ? `${s.plan.price.currency || "INR"} ${s.plan.price.amount}` : "—",
      status: (s.status || "incomplete").toUpperCase(),
      renews: s.currentPeriodEnd ? new Date(s.currentPeriodEnd).toLocaleDateString() : "—",
    }));

    return (
      <div className="space-y-4">
        {revHeader}
        {subsLoading ? (
          <div className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>Loading subscriptions...</div>
        ) : subsError ? (
          <div className={`rounded-2xl border p-6 text-center ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}><p className="text-[14px] font-semibold">Failed to load subscriptions</p><button type="button" onClick={() => refetchSubs()} className="mt-3 rounded-lg border px-4 py-1.5 text-[12px]">Retry</button></div>
        ) : (
          <DataTableCard
            title="Subscriptions"
            csvFilename={`${activeView}.csv`}
            rows={subs}
            columns={[
              { key: "org", label: "Subscriber" },
              { key: "plan", label: "Plan" },
              { key: "interval", label: "Interval" },
              { key: "amount", label: "Amount" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "renews", label: "Renews" },
            ]}
          />
        )}
      </div>
    );
  }

  // 7. Platform Analytics
  if (activeView === "analytics") {
    const a = analyticsRes?.data;
    const e = engagementRes?.data;
    const t = a?.totals || {};
    const g = a?.growth || {};
    const fmt = (v) => (typeof v === "number" ? v.toLocaleString() : "0");

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">Platform Analytics</h1>
            <p className="text-[13px] text-[#71717A]">Live aggregated platform metrics ({period}).</p>
          </div>
          <div className="flex gap-1.5">
            {["7d", "30d", "90d", "12m"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-lg border px-3 py-1.5 text-[12px] font-medium ${
                  period === p
                    ? isDark ? "border-[#F5F5F5] bg-[#F5F5F5] text-[#080808]" : "border-[#111111] bg-[#111111] text-white"
                    : isDark ? "border-[#27272A] bg-[#111111] text-[#A1A1AA]" : "border-[#E5E5E9] bg-white text-[#52525B]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {analyticsLoading ? (
          <div className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>Loading analytics...</div>
        ) : analyticsError ? (
          <div className={`rounded-2xl border p-6 text-center ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>
            <p className="text-[14px] font-semibold">Failed to load analytics</p>
            <button type="button" onClick={() => refetchAnalytics()} className="mt-3 rounded-lg border px-4 py-1.5 text-[12px]">Retry</button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Users" value={fmt(t.totalUsers)} delta={`${fmt(g.newUsers)} new in ${period}`} />
            <StatCard label="Individual Users" value={fmt(t.individualUsers)} delta="Independent accounts" />
            <StatCard label="Organizations" value={fmt(t.totalOrganizations)} delta={`${fmt(g.newOrganizations)} new in ${period}`} />
            <StatCard label="Employees" value={fmt(t.totalEmployees)} delta="Active members" />
            <StatCard label="Active Users" value={fmt(t.activeUsers)} delta={`${e?.activeRate ?? 0}% active rate`} />
            <StatCard label="Inactive Users" value={fmt(t.inactiveUsers)} delta="Account status breakdown" />
            <StatCard label="Active Subscriptions" value={fmt(t.activeSubscriptions)} delta="Active & trialing" />
            <StatCard label="Snapshots" value={fmt(e?.snapshots?.length ?? 0)} delta={`In ${period}`} />
          </div>
        )}
      </div>
    );
  }

  // 8. Support Management
  if (activeView === "support") {
    const stats = supportStatsRes?.data;
    const statusCount = (s) => stats?.byStatus?.find((x) => x.status === s)?.count ?? 0;
    const rows = (ticketsRes?.data?.items || []).map((t) => ({
      id: t.ticketId || t._id,
      subject: t.subject || "—",
      org: t.organization?.name || t.createdBy?.fullName || "—",
      category: t.category || "GENERAL",
      priority: t.priority || "MEDIUM",
      status: t.status || "OPEN",
      created: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "—",
    }));

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Tickets" value={String(stats?.total ?? 0)} delta="All tickets" />
          <StatCard label="Open" value={String(statusCount("OPEN"))} delta="Awaiting triage" />
          <StatCard label="In Progress" value={String(statusCount("IN_PROGRESS"))} delta="Being handled" />
          <StatCard label="Resolved" value={String(statusCount("RESOLVED"))} delta="Completed" />
        </div>

        {ticketsLoading ? (
          <div className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>Loading tickets...</div>
        ) : ticketsError ? (
          <div className={`rounded-2xl border p-6 text-center ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>
            <p className="text-[14px] font-semibold">Failed to load support tickets</p>
            <button type="button" onClick={() => refetchTickets()} className="mt-3 rounded-lg border px-4 py-1.5 text-[12px]">Retry</button>
          </div>
        ) : (
          <DataTableCard
            title="Support Tickets"
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search tickets..."
            csvFilename="tickets.csv"
            rows={rows}
            onRowClick={(r) => setSelectedRow(r)}
            columns={[
              { key: "id", label: "Ticket ID" },
              { key: "subject", label: "Subject" },
              { key: "org", label: "Organization / User" },
              { key: "category", label: "Category" },
              { key: "priority", label: "Priority", render: (r) => <StatusBadge status={r.priority} /> },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "created", label: "Created" },
              {
                key: "actions",
                label: "Action",
                render: (r) =>
                  r.status === "RESOLVED" || r.status === "CLOSED" ? (
                    <StatusBadge status={r.status} />
                  ) : (
                    <button
                      type="button"
                      disabled={isResolvingTicket}
                      onClick={(e) => {
                        e.stopPropagation();
                        resolveTicket({ ticketId: r.id });
                      }}
                      className={`rounded-md border px-2.5 py-1 text-[11.5px] font-medium disabled:opacity-50 ${isDark ? "border-[#27272A] bg-[#161618]" : "border-[#E5E5E9] bg-[#F4F4F5]"}`}
                    >
                      Resolve
                    </button>
                  ),
              },
            ]}
          />
        )}

        <DetailModal title="Ticket Details" data={selectedRow} onClose={() => setSelectedRow(null)} />
      </div>
    );
  }

  // 9. System Monitoring
  if (activeView.startsWith("system")) {
    const health = sysHealthRes?.data || {};
    const servicesList = Array.isArray(sysServicesRes?.data?.services)
      ? sysServicesRes.data.services
      : Array.isArray(sysServicesRes?.data)
        ? sysServicesRes.data
        : [];

    const cards =
      servicesList.length > 0
        ? servicesList.map((svc, i) => ({
            id: svc.serviceType || svc.name || i,
            name: svc.name || svc.serviceType || "Service",
            status: svc.status || "UNKNOWN",
            latency:
              typeof svc.responseTimeMs === "number"
                ? `${svc.responseTimeMs}ms`
                : typeof svc.latency === "number"
                  ? `${svc.latency}ms`
                  : "Not available",
            checkedAt: svc.checkedAt
              ? new Date(svc.checkedAt).toLocaleString()
              : null,
          }))
        : [
            { id: "api", name: "Backend API", status: health.status || health.api || "UNKNOWN", latency: "Not available" },
            { id: "database", name: "Database (MongoDB)", status: health.database?.status || health.database || "UNKNOWN", latency: typeof health.database?.latencyMs === "number" ? `${health.database.latencyMs}ms` : "Not available" },
            { id: "email", name: "Email Service (SMTP)", status: health.email?.status || health.email || "UNKNOWN", latency: "Not available" },
            { id: "storage", name: "Cloud Storage", status: health.storage?.status || health.storage || "UNKNOWN", latency: "Not available" },
          ];

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">System Monitoring</h1>
            <p className="text-[13px] text-[#71717A]">Live backend, database, and external service health.</p>
          </div>
          <button
            type="button"
            onClick={() => refetchSys()}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {sysLoading ? (
          <div className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>Loading system health...</div>
        ) : sysError ? (
          <div className={`rounded-2xl border p-6 text-center ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>
            <p className="text-[14px] font-semibold">Failed to load system monitoring data</p>
            <button type="button" onClick={() => refetchSys()} className="mt-3 rounded-lg border px-4 py-1.5 text-[12px]">Retry</button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((svc) => (
              <div
                key={svc.id}
                className={`rounded-2xl border p-5 ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-semibold">{svc.name}</h3>
                  <StatusBadge status={svc.status} />
                </div>
                <p className="mt-3 text-[12.5px] text-[#71717A]">
                  Latency: {svc.latency}
                </p>
                {svc.checkedAt && (
                  <p className="mt-1 text-[11px] text-[#71717A]">
                    Checked: {svc.checkedAt}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 10. Security & Access
  if (activeView.startsWith("security")) {
    const so = secOverviewRes?.data || {};
    const statsHeader = (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Security Events" value={String(so.totalEvents ?? so.total ?? 0)} delta="Recorded events" />
        <StatCard label="Failed Logins" value={String(so.failedLogins ?? 0)} delta="Login failures" />
        <StatCard label="Successful Logins" value={String(so.successfulLogins ?? 0)} delta="Login successes" />
        <StatCard label="Suspended Accounts" value={String(so.suspendedUsers ?? 0)} delta="Current count" />
      </div>
    );

    if (activeView === "security-audit") {
      const rawLogs = auditRes?.data?.logs || auditRes?.data?.items || auditRes?.data || [];
      const rows = (Array.isArray(rawLogs) ? rawLogs : []).map((l) => ({
        id: l._id || l.id,
        actor: l.actor?.name || l.actor?.email || String(l.actor || "System"),
        action: l.action || "—",
        resource: l.resourceType ? `${l.resourceType}${l.resourceId ? ` (${String(l.resourceId).slice(-6)})` : ""}` : "—",
        status: l.status || "SUCCESS",
        time: l.createdAt ? new Date(l.createdAt).toLocaleString() : "—",
      }));

      return (
        <div className="space-y-4">
          {statsHeader}
          {auditLoading ? (
            <div className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>Loading audit logs...</div>
          ) : auditError ? (
            <div className={`rounded-2xl border p-6 text-center ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>
              <p className="text-[14px] font-semibold">Failed to load audit logs</p>
              <button type="button" onClick={() => refetchAudit()} className="mt-3 rounded-lg border px-4 py-1.5 text-[12px]">Retry</button>
            </div>
          ) : (
            <DataTableCard
              title="Audit Logs"
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search audit logs..."
              csvFilename="audit-logs.csv"
              rows={rows}
              onRowClick={(r) => setSelectedRow(r)}
              columns={[
                { key: "actor", label: "Actor" },
                { key: "action", label: "Action" },
                { key: "resource", label: "Resource" },
                { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
                { key: "time", label: "Timestamp" },
              ]}
            />
          )}
          <DetailModal title="Audit Log Details" data={selectedRow} onClose={() => setSelectedRow(null)} />
        </div>
      );
    }

    const rawEvents = secEventsRes?.data?.events || secEventsRes?.data?.items || secEventsRes?.data || [];
    const rows = (Array.isArray(rawEvents) ? rawEvents : []).map((e) => ({
      id: e._id || e.id,
      event: e.eventType || e.type || "—",
      email: e.user?.email || e.email || "—",
      ip: e.ipAddress || "Not available",
      status: e.status || e.severity || "INFO",
      time: e.createdAt ? new Date(e.createdAt).toLocaleString() : "—",
    }));

    return (
      <div className="space-y-4">
        {statsHeader}
        {secEventsLoading ? (
          <div className={`rounded-2xl border p-8 text-center text-[13px] text-[#71717A] ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>Loading security events...</div>
        ) : secEventsError ? (
          <div className={`rounded-2xl border p-6 text-center ${isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"}`}>
            <p className="text-[14px] font-semibold">Failed to load security events</p>
            <button type="button" onClick={() => refetchSecEvents()} className="mt-3 rounded-lg border px-4 py-1.5 text-[12px]">Retry</button>
          </div>
        ) : (
          <DataTableCard
            title={
              activeView === "security-failed"
                ? "Failed Login Attempts"
                : activeView === "security-roles"
                  ? "Roles & Permissions"
                  : "Login Activity"
            }
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search security events..."
            csvFilename={`${activeView}.csv`}
            rows={rows}
            onRowClick={(r) => setSelectedRow(r)}
            columns={[
              { key: "event", label: "Event" },
              { key: "email", label: "Email" },
              { key: "ip", label: "IP Address" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "time", label: "Timestamp" },
            ]}
          />
        )}
        <DetailModal title="Security Event Details" data={selectedRow} onClose={() => setSelectedRow(null)} />
      </div>
    );
  }

  // 11. Platform Settings
  const apiSettings = settingsRes?.data || {};
  const general = apiSettings.general || {};
  const maintenance = apiSettings.maintenance || {};
  const registration = apiSettings.registration || {};

  const handleSaveSettings = async () => {
    setSavedMsg("");
    try {
      await saveSettingsMutation({
        general: { platformName: settings.platformName ?? general.platformName ?? "" },
        maintenance: { enabled: Boolean(settings.maintenanceMode ?? maintenance.enabled) },
        registration: {
          individualEnabled: Boolean(settings.individualRegistration ?? registration.individualEnabled),
          organizationEnabled: Boolean(settings.organizationRegistration ?? registration.organizationEnabled),
          emailVerificationRequired: Boolean(settings.emailVerificationRequired ?? registration.emailVerificationRequired),
        },
      }).unwrap();
      setSavedMsg("Settings saved to database.");
    } catch (err) {
      setSavedMsg(err?.data?.message || "Failed to save settings.");
    }
  };

  return (
    <div
      className={`max-w-2xl rounded-2xl border p-6 ${
        isDark
          ? "border-[#27272A] bg-[#111111]"
          : "border-[#E5E5E9] bg-white"
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[18px] font-semibold">Platform Settings</h2>
          <p className="mt-1 text-[13px] text-[#71717A]">
            Manage global platform configuration backed by MongoDB.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetchSettings()}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium ${
            isDark ? "border-[#27272A] bg-[#161618]" : "border-[#E5E5E9] bg-[#F4F4F5]"
          }`}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reload
        </button>
      </div>

      {settingsLoading ? (
        <p className="mt-6 text-[13px] text-[#71717A]">Loading platform settings...</p>
      ) : settingsError ? (
        <div className="mt-6">
          <p className="text-[13px] font-medium">Failed to load platform settings.</p>
          <button type="button" onClick={() => refetchSettings()} className="mt-2 rounded-lg border px-3 py-1 text-[12px]">Retry</button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-[12.5px] font-medium">Platform Name</label>
            <input
              type="text"
              value={settings.platformName ?? general.platformName ?? ""}
              onChange={(e) =>
                setSettings((p) => ({ ...p, platformName: e.target.value }))
              }
              className={`h-10 w-full rounded-lg border px-3 text-[13px] outline-none ${
                isDark
                  ? "border-[#27272A] bg-[#161618]"
                  : "border-[#E5E5E9] bg-[#FAFAFA]"
              }`}
            />
          </div>

          {[
            { key: "maintenanceMode", label: "Maintenance Mode", live: maintenance.enabled },
            { key: "individualRegistration", label: "Allow Individual Registration", live: registration.individualEnabled },
            { key: "organizationRegistration", label: "Allow Organization Registration", live: registration.organizationEnabled },
            { key: "emailVerificationRequired", label: "Require Email OTP Verification", live: registration.emailVerificationRequired },
          ].map((item) => (
            <label
              key={item.key}
              className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-[13px] ${
                isDark ? "border-[#27272A]" : "border-[#E5E5E9]"
              }`}
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={Boolean(settings[item.key] ?? item.live)}
                onChange={(e) =>
                  setSettings((p) => ({ ...p, [item.key]: e.target.checked }))
                }
                className="h-4 w-4 accent-black"
              />
            </label>
          ))}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={isSavingSettings}
              onClick={handleSaveSettings}
              className={`h-10 rounded-lg px-5 text-[13px] font-medium transition-colors disabled:opacity-50 ${
                isDark
                  ? "bg-[#F5F5F5] text-[#080808] hover:bg-white"
                  : "bg-[#111111] text-white hover:bg-[#242424]"
              }`}
            >
              {isSavingSettings ? "Saving..." : "Save Changes"}
            </button>
            {savedMsg && (
              <span className="text-[12.5px] text-[#71717A]">{savedMsg}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


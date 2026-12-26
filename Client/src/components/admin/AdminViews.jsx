import React, { useState } from "react";
import { Check, X } from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import {
  OVERVIEW_STATS,
  GROWTH_SERIES,
  RECENT_ACTIVITIES,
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
  const [selectedRow, setSelectedRow] = useState(null);
  const [orgs, setOrgs] = useState(MOCK_ORGANIZATIONS);
  const [settings, setSettings] = useState(DEFAULT_ADMIN_SETTINGS);
  const [savedMsg, setSavedMsg] = useState("");

  const q = search.trim().toLowerCase();

  const updateOrgVerification = (id, verification) => {
    setOrgs((prev) =>
      prev.map((o) => (o.id === id ? { ...o, verification } : o))
    );
  };

  // 1. Overview Dashboard
  if (activeView === "overview") {
    const series = GROWTH_SERIES[period] || GROWTH_SERIES["30d"];
    const maxUsers = Math.max(...series.map((s) => s.users), 1);
    const maxOrgs = Math.max(...series.map((s) => s.orgs), 1);
    const maxRev = Math.max(...series.map((s) => s.rev), 1);

    const kpiCards = [
      { label: "Total users", value: "48,290", delta: "↗ 8.2% vs previous period" },
      { label: "Individual users", value: "41,960", delta: "↗ 7.1% vs previous period" },
      { label: "Organizations", value: "1,284", delta: "↗ 11.4% vs previous period" },
      { label: "Employees", value: "6,330", delta: "↗ 9.6% vs previous period" },
      { label: "Active users", value: "31,475", delta: "↗ 5.3% vs previous period" },
      { label: "Inactive users", value: "16,815", delta: "↘ 2.1% vs previous period" },
      { label: "Total revenue", value: "$386.4k", delta: "↗ 14.8% vs previous period" },
      { label: "Active subscriptions", value: "2,184", delta: "↗ 6.7% vs previous period" },
    ];

    const healthItems = [
      "Backend API status",
      "Database connectivity",
      "Email delivery status",
      "Cloudinary integration",
      "API error rate",
      "System uptime",
      "Service availability",
    ];

    const linePoints = (arr, maxVal, key) =>
      arr
        .map((d, i) => {
          const x = arr.length === 1 ? 150 : (i / (arr.length - 1)) * 300;
          const y = 110 - (d[key] / maxVal) * 90;
          return `${x},${y}`;
        })
        .join(" ");

    return (
      <div className="space-y-6">
        <div
          className={`rounded-xl border px-4 py-2.5 text-[12px] ${
            isDark
              ? "border-[#27272A] bg-[#111111] text-[#A1A1AA]"
              : "border-[#E5E5E9] bg-[#F4F4F5] text-[#52525B]"
          }`}
        >
          <strong>Sample data.</strong> Every figure on these screens is a placeholder for layout. The real dashboard reads from your backend and shows an empty or &quot;awaiting integration&quot; state where an API does not exist yet.
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">Overview</h1>
            <p className="text-[13px] text-[#71717A]">
              Platform-wide status across individuals, organizations, revenue and security.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["7d", "30d", "90d"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  period === p
                    ? isDark
                      ? "border-[#F5F5F5] bg-[#F5F5F5] text-[#080808]"
                      : "border-[#111111] bg-[#111111] text-white"
                    : isDark
                      ? "border-[#27272A] bg-[#111111] text-[#A1A1AA]"
                      : "border-[#E5E5E9] bg-white text-[#52525B]"
                }`}
              >
                {p === "7d" ? "7 days" : p === "30d" ? "30 days" : "90 days"}
              </button>
            ))}
          </div>
        </div>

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
            <h3 className="text-[14px] font-semibold">Overall user growth</h3>
            <p className="text-[11.5px] text-[#71717A]">Total accounts ({period})</p>
            <svg viewBox="0 0 300 120" className="mt-4 h-36 w-full overflow-visible">
              <polyline
                fill="none"
                stroke={isDark ? "#F5F5F5" : "#111111"}
                strokeWidth="2"
                points={linePoints(series, maxUsers, "users")}
              />
            </svg>
          </div>

          <div
            className={`rounded-2xl border p-5 ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-semibold">Individual vs organization growth</h3>
                <p className="text-[11.5px] text-[#71717A]">New accounts per period</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#71717A]">
                <span className="flex items-center gap-1">
                  <span className={`inline-block h-2 w-2 rounded-xs ${isDark ? "bg-white" : "bg-black"}`} />
                  Individual
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-xs bg-zinc-500" />
                  Organization
                </span>
              </div>
            </div>
            <svg viewBox="0 0 300 120" className="mt-4 h-36 w-full overflow-visible">
              <polyline
                fill="none"
                stroke={isDark ? "#F5F5F5" : "#111111"}
                strokeWidth="2"
                points={linePoints(series, maxUsers, "users")}
              />
              <polyline
                fill="none"
                stroke="#71717A"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                points={linePoints(series, maxOrgs, "orgs")}
              />
            </svg>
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
            <p className="text-[11.5px] text-[#71717A]">Collected per period (USD)</p>
            <div className="mt-6 flex h-36 items-end gap-3">
              {series.map((bar, idx) => (
                <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className={`w-full rounded-t-md transition-all ${
                      idx === series.length - 1
                        ? isDark
                          ? "bg-[#F5F5F5]"
                          : "bg-[#111111]"
                        : isDark
                          ? "bg-zinc-600"
                          : "bg-zinc-400"
                    }`}
                    style={{ height: `${Math.max(12, Math.round((bar.rev / maxRev) * 116))}px` }}
                  />
                  <span className="text-[11px] text-[#71717A]">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <h3 className="text-[14px] font-semibold">Organization registration trends</h3>
            <p className="text-[11.5px] text-[#71717A]">New organizations per period</p>
            <div className="mt-6 flex h-36 items-end gap-3">
              {series.map((bar, idx) => (
                <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className={`w-full rounded-t-md transition-all ${
                      idx === series.length - 1
                        ? isDark
                          ? "bg-[#F5F5F5]"
                          : "bg-[#111111]"
                        : isDark
                          ? "bg-zinc-600"
                          : "bg-zinc-400"
                    }`}
                    style={{ height: `${Math.max(12, Math.round((bar.orgs / maxOrgs) * 116))}px` }}
                  />
                  <span className="text-[11px] text-[#71717A]">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 3 Charts: Subscription Distribution + Active vs Inactive + Platform Engagement */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div
            className={`rounded-2xl border p-5 ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <h3 className="text-[14px] font-semibold">Subscription distribution</h3>
            <p className="text-[11.5px] text-[#71717A]">2,184 active paid subscriptions</p>
            <div className="mt-5 flex items-center gap-5">
              <div
                className="h-24 w-24 shrink-0 rounded-full"
                style={{
                  background: isDark
                    ? "conic-gradient(#F5F5F5 0% 16%, #A1A1AA 16% 54%, #52525B 54% 100%)"
                    : "conic-gradient(#111111 0% 16%, #71717A 16% 54%, #D4D4D8 54% 100%)",
                  WebkitMask: "radial-gradient(farthest-side, transparent 62%, #000 63%)",
                  mask: "radial-gradient(farthest-side, transparent 62%, #000 63%)",
                }}
              />
              <div className="space-y-2 text-[12.5px]">
                <div className="flex justify-between gap-4"><span className="text-[#71717A]">Starter</span><span className="font-medium">46%</span></div>
                <div className="flex justify-between gap-4"><span className="text-[#71717A]">Professional</span><span className="font-medium">38%</span></div>
                <div className="flex justify-between gap-4"><span className="text-[#71717A]">Enterprise</span><span className="font-medium">16%</span></div>
              </div>
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <h3 className="text-[14px] font-semibold">Active vs inactive users</h3>
            <p className="text-[11.5px] text-[#71717A]">Signed in within 30 days</p>
            <div className={`mt-5 h-2.5 w-full overflow-hidden rounded-full ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`}>
              <div className={`h-full rounded-full ${isDark ? "bg-[#F5F5F5]" : "bg-[#111111]"}`} style={{ width: "65.2%" }} />
            </div>
            <div className="mt-4 space-y-2 text-[12.5px]">
              <div className="flex justify-between"><span className="text-[#71717A]">Active</span><span className="font-medium">31,475 · 65.2%</span></div>
              <div className="flex justify-between"><span className="text-[#71717A]">Inactive</span><span className="font-medium">16,815 · 34.8%</span></div>
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <h3 className="text-[14px] font-semibold">Platform engagement</h3>
            <p className="text-[11.5px] text-[#71717A]">Sessions per period</p>
            <svg viewBox="0 0 300 100" className="mt-4 h-24 w-full overflow-visible">
              <polyline
                fill="none"
                stroke={isDark ? "#F5F5F5" : "#111111"}
                strokeWidth="2"
                points="0,70 40,40 80,60 120,65 160,30 200,52 240,22 300,38"
              />
            </svg>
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
            <div className="space-y-2.5">
              {RECENT_ACTIVITIES.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start justify-between gap-2 border-b pb-2.5 text-[12.5px] last:border-0 ${
                    isDark ? "border-[#27272A]" : "border-[#E5E5E9]"
                  }`}
                >
                  <div>
                    <p className="font-medium leading-snug">{item.action}</p>
                    <p className="mt-0.5 text-[11px] text-[#71717A]">{item.type}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#71717A]">{item.time}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 ${
              isDark ? "border-[#27272A] bg-[#111111]" : "border-[#E5E5E9] bg-white"
            }`}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[14px] font-semibold">Platform health</h3>
              <StatusBadge status="Awaiting integration" />
            </div>
            <div className="divide-y divide-current/5">
              {healthItems.map((name) => (
                <div key={name} className="flex items-center justify-between py-2.5 text-[12.5px]">
                  <span className={isDark ? "text-[#A1A1AA]" : "text-[#52525B]"}>{name}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] text-[#71717A] ${isDark ? "border-[#27272A]" : "border-[#E5E5E9]"}`}>
                    Not connected
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. User Management
  if (activeView.startsWith("users")) {
    let rows = MOCK_USERS;
    let title = "All Users";
    if (activeView === "users-individual") {
      rows = MOCK_USERS.filter((u) => u.accountType === "INDIVIDUAL");
      title = "Individual Users";
    } else if (activeView === "users-suspended") {
      rows = MOCK_USERS.filter((u) => u.status === "SUSPENDED");
      title = "Suspended Accounts";
    } else if (activeView === "users-activity") {
      title = "User Activity";
    }
    const filtered = q
      ? rows.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q)
        )
      : rows;

    return (
      <>
        <DataTableCard
          title={title}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search users..."
          csvFilename={`${activeView}.csv`}
          rows={filtered}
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
          ]}
        />
        <DetailModal
          title="User Details"
          data={selectedRow}
          onClose={() => setSelectedRow(null)}
        />
      </>
    );
  }

  // 3. Organization Management
  if (activeView.startsWith("orgs")) {
    let title = "All Organizations";
    let rows = orgs;
    if (activeView === "orgs-verification") {
      title = "Organization Verification";
    } else if (activeView === "orgs-activity") {
      title = "Organization Activity";
    } else if (activeView === "orgs-performance") {
      title = "Organization Performance";
    }
    const filtered = q
      ? rows.filter(
          (o) =>
            o.name.toLowerCase().includes(q) ||
            o.owner.toLowerCase().includes(q)
        )
      : rows;

    return (
      <>
        <DataTableCard
          title={title}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search organizations..."
          csvFilename={`${activeView}.csv`}
          rows={filtered}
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
              key: "verification",
              label: "Verification",
              render: (r) => <StatusBadge status={r.verification} />,
            },
            ...(activeView === "orgs-verification"
              ? [
                  {
                    key: "actions",
                    label: "Actions",
                    render: (r) => (
                      <div
                        className="flex gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => updateOrgVerification(r.id, "VERIFIED")}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3 w-3" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => updateOrgVerification(r.id, "REJECTED")}
                          className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-red-700"
                        >
                          <X className="h-3 w-3" />
                          Reject
                        </button>
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
        <DetailModal
          title="Organization Details"
          data={selectedRow}
          onClose={() => setSelectedRow(null)}
        />
      </>
    );
  }

  // 4. Employee Monitoring
  if (activeView === "employees") {
    const filtered = q
      ? MOCK_EMPLOYEES.filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.org.toLowerCase().includes(q)
        )
      : MOCK_EMPLOYEES;
    return (
      <DataTableCard
        title="Employee Monitoring"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search employees..."
        csvFilename="employees.csv"
        rows={filtered}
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
    );
  }

  // 5. Communications
  if (activeView === "communications") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Emails Tracked (Sample)" value="18,420" delta="Awaiting integration" />
          <StatCard label="Active Conversations" value="1,284" delta="Awaiting integration" />
          <StatCard label="Scheduled Meetings" value="392" delta="Awaiting integration" />
        </div>
        <div
          className={`rounded-2xl border p-8 text-center text-[13.5px] text-[#71717A] ${
            isDark
              ? "border-[#27272A] bg-[#111111]"
              : "border-[#E5E5E9] bg-white"
          }`}
        >
          Communication monitoring metadata will appear here once connected to
          live backend telemetry.
        </div>
      </div>
    );
  }

  // 6. Subscription & Revenue
  if (activeView.startsWith("billing")) {
    if (activeView === "billing-plans") {
      return (
        <div className="grid gap-4 md:grid-cols-3">
          {MOCK_PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl border p-6 ${
                isDark
                  ? "border-[#27272A] bg-[#111111]"
                  : "border-[#E5E5E9] bg-white"
              }`}
            >
              <h3 className="text-[16px] font-semibold">{plan.name}</h3>
              <p className="mt-2 text-[26px] font-semibold">{plan.price}</p>
              <ul className="mt-4 space-y-2 text-[13px] text-[#71717A]">
                <li>Users: {plan.users}</li>
                <li>Contacts: {plan.contacts}</li>
                <li>AI Requests: {plan.ai}</li>
                <li>Active Orgs: {plan.active}</li>
              </ul>
            </div>
          ))}
        </div>
      );
    }

    return (
      <DataTableCard
        title="Subscriptions & Transactions"
        csvFilename={`${activeView}.csv`}
        rows={MOCK_SUBSCRIPTIONS}
        columns={[
          { key: "org", label: "Organization" },
          { key: "plan", label: "Plan" },
          { key: "interval", label: "Interval" },
          { key: "amount", label: "Amount" },
          {
            key: "status",
            label: "Status",
            render: (r) => <StatusBadge status={r.status} />,
          },
          { key: "renews", label: "Renews" },
        ]}
      />
    );
  }

  // 7. Platform Analytics
  if (activeView === "analytics") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="API Requests (30d)" value="2.4M" delta="Sample data" />
        <StatCard label="AI Requests (30d)" value="84.2k" delta="Sample data" />
        <StatCard label="Avg Response Time" value="142ms" delta="Sample data" />
        <StatCard label="Error Rate" value="0.18%" delta="Sample data" />
      </div>
    );
  }

  // 8. Support Management
  if (activeView === "support") {
    return (
      <DataTableCard
        title="Support Tickets"
        csvFilename="tickets.csv"
        rows={MOCK_TICKETS}
        columns={[
          { key: "id", label: "Ticket ID" },
          { key: "subject", label: "Subject" },
          { key: "org", label: "Organization" },
          { key: "category", label: "Category" },
          {
            key: "priority",
            label: "Priority",
            render: (r) => <StatusBadge status={r.priority} />,
          },
          {
            key: "status",
            label: "Status",
            render: (r) => <StatusBadge status={r.status} />,
          },
          { key: "created", label: "Created" },
        ]}
      />
    );
  }

  // 9. System Monitoring
  if (activeView.startsWith("system")) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MOCK_SYSTEM_SERVICES.map((svc) => (
          <div
            key={svc.id}
            className={`rounded-2xl border p-5 ${
              isDark
                ? "border-[#27272A] bg-[#111111]"
                : "border-[#E5E5E9] bg-white"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold">{svc.name}</h3>
              <StatusBadge status={svc.status} />
            </div>
            <p className="mt-3 text-[12.5px] text-[#71717A]">
              Latency: {svc.latency}
            </p>
          </div>
        ))}
      </div>
    );
  }

  // 10. Security & Access
  if (activeView.startsWith("security")) {
    if (activeView === "security-audit") {
      return (
        <DataTableCard
          title="Audit Logs"
          csvFilename="audit-logs.csv"
          rows={MOCK_AUDIT_LOGS}
          columns={[
            { key: "actor", label: "Actor" },
            { key: "action", label: "Action" },
            { key: "resource", label: "Resource" },
            {
              key: "status",
              label: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
            { key: "time", label: "Timestamp" },
          ]}
        />
      );
    }

    const rows =
      activeView === "security-failed"
        ? MOCK_SECURITY_EVENTS.filter((e) => e.status === "FAILED")
        : MOCK_SECURITY_EVENTS;

    return (
      <DataTableCard
        title={
          activeView === "security-failed"
            ? "Failed Login Attempts"
            : activeView === "security-roles"
              ? "Roles & Permissions"
              : "Login Activity"
        }
        csvFilename={`${activeView}.csv`}
        rows={rows}
        columns={[
          { key: "event", label: "Event" },
          { key: "email", label: "Email" },
          { key: "ip", label: "IP Address" },
          {
            key: "status",
            label: "Status",
            render: (r) => <StatusBadge status={r.status} />,
          },
          { key: "time", label: "Time" },
        ]}
      />
    );
  }

  // 11. Platform Settings
  return (
    <div
      className={`max-w-2xl rounded-2xl border p-6 ${
        isDark
          ? "border-[#27272A] bg-[#111111]"
          : "border-[#E5E5E9] bg-white"
      }`}
    >
      <h2 className="text-[18px] font-semibold">Platform Settings</h2>
      <p className="mt-1 text-[13px] text-[#71717A]">
        Local UI preview controls. Changes are stored in component state only.
      </p>

      <div className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <label className="text-[12.5px] font-medium">Platform Name</label>
          <input
            type="text"
            value={settings.platformName}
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
          { key: "maintenanceMode", label: "Maintenance Mode" },
          { key: "individualRegistration", label: "Allow Individual Registration" },
          { key: "organizationRegistration", label: "Allow Organization Registration" },
          { key: "emailVerificationRequired", label: "Require Email OTP Verification" },
          { key: "aiInsightsEnabled", label: "Enable AI Insights Feature Flag" },
          { key: "securityAlertsEnabled", label: "Enable Security Alerts" },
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
              checked={Boolean(settings[item.key])}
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
            onClick={() => {
              setSavedMsg("Settings saved locally (sample state).");
              setTimeout(() => setSavedMsg(""), 2500);
            }}
            className={`h-10 rounded-lg px-5 text-[13px] font-medium transition-colors ${
              isDark
                ? "bg-[#F5F5F5] text-[#080808] hover:bg-white"
                : "bg-[#111111] text-white hover:bg-[#242424]"
            }`}
          >
            Save Changes
          </button>
          {savedMsg && (
            <span className="text-[12.5px] text-emerald-500">{savedMsg}</span>
          )}
        </div>
      </div>
    </div>
  );
}


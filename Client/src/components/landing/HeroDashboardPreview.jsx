import React from "react";
import {
  LayoutDashboard,
  Users,
  Target,
  Briefcase,
  CheckSquare,
  BarChart3,
  Settings,
  ArrowUpRight,
} from "lucide-react";
import { useTheme } from "@/context/Themecontext";

const SIDEBAR_ITEMS = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Contacts", icon: Users },
  { label: "Leads", icon: Target },
  { label: "Deals", icon: Briefcase },
  { label: "Activities", icon: CheckSquare },
  { label: "Reports", icon: BarChart3 },
  { label: "Settings", icon: Settings },
];

const METRICS = [
  { label: "Total Contacts", value: "2,847", delta: "+12.4% vs last month" },
  { label: "Active Leads", value: "318", delta: "+8.1% vs last month" },
  { label: "Pipeline Value", value: "$1.28M", delta: "+18.2% vs last month" },
  { label: "Revenue (MTD)", value: "$186.4k", delta: "+9.6% vs last month" },
];

const PIPELINE_STAGES = [
  { stage: "Lead", value: "$420k", pct: 85 },
  { stage: "Qualified", value: "$380k", pct: 72 },
  { stage: "Proposal", value: "$290k", pct: 54 },
  { stage: "Negotiation", value: "$190k", pct: 36 },
];

const ACTIVITIES = [
  { text: "Priya Nair moved Acme Corp to Negotiation", time: "2m" },
  { text: "Alex completed proposal review for Meridian", time: "18m" },
  { text: "New lead from web form: Northlight Studio", time: "1h" },
  { text: "Call logged with Sam Chen, 15 min", time: "3h" },
];

export default function HeroDashboardPreview() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      className={`animate-kairo-fade-up mx-auto mt-10 w-full max-w-[1200px] overflow-hidden rounded-2xl border shadow-2xl transition-colors duration-300 ${
        isDark
          ? "border-[#27272A] bg-[#111111] shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
          : "border-[#E5E5E5] bg-white shadow-[0_24px_80px_rgba(0,0,0,0.08)]"
      }`}
      style={{ animationDelay: "320ms" }}
    >
      {/* Window Chrome */}
      <div
        className={`flex items-center justify-between border-b px-4 py-2.5 text-[11px] transition-colors ${
          isDark
            ? "border-[#27272A] bg-[#0D0D0D] text-[#71717A]"
            : "border-[#E5E5E5] bg-[#F8F8F8] text-[#71717A]"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-500/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-500/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-500/40" />
        </div>
        <span className="font-medium">Kairo Workspace · Overview</span>
        <span
          className={`rounded border px-2 py-0.5 text-[10px] ${
            isDark ? "border-[#27272A]" : "border-[#E5E5E5] bg-white"
          }`}
        >
          Sample data
        </span>
      </div>

      {/* Dashboard Body */}
      <div className="grid md:grid-cols-[200px_1fr]">
        {/* Sidebar */}
        <aside
          className={`hidden border-r p-4 md:block ${
            isDark
              ? "border-[#27272A] bg-[#0D0D0D]"
              : "border-[#E5E5E5] bg-[#F8F8F8]"
          }`}
        >
          <div
            className={`mb-4 rounded-lg border px-2.5 py-2 text-[12px] font-medium ${
              isDark
                ? "border-[#27272A] bg-[#161616] text-[#F5F5F5]"
                : "border-[#E5E5E5] bg-white text-[#111111]"
            }`}
          >
            Acme Studio
          </div>
          <nav className="space-y-1">
            {SIDEBAR_ITEMS.map(({ label, icon: Icon, active }) => (
              <div
                key={label}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                  active
                    ? isDark
                      ? "bg-[#161616] text-[#F5F5F5]"
                      : "bg-white text-[#111111] shadow-xs"
                    : isDark
                      ? "text-[#71717A] hover:text-[#A1A1AA]"
                      : "text-[#71717A] hover:text-[#111111]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3
                className={`text-[15px] font-semibold ${
                  isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                }`}
              >
                Overview
              </h3>
              <p className="text-[11.5px] text-[#71717A]">
                Your workspace, deals, pipeline and team activity
              </p>
            </div>
            <span
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                isDark
                  ? "border-[#27272A] bg-[#161616] text-[#A1A1AA]"
                  : "border-[#E5E5E5] bg-[#F8F8F8] text-[#52525B]"
              }`}
            >
              Last 30 Days
            </span>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {METRICS.map((m) => (
              <div
                key={m.label}
                className={`rounded-xl border p-3.5 transition-colors ${
                  isDark
                    ? "border-[#27272A] bg-[#161616]/60 hover:border-zinc-700"
                    : "border-[#E5E5E5] bg-[#FAFAFA] hover:border-zinc-300"
                }`}
              >
                <p className="text-[11px] text-[#71717A]">{m.label}</p>
                <p
                  className={`mt-1 text-[18px] font-semibold tracking-tight ${
                    isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                  }`}
                >
                  {m.value}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[10.5px] text-[#71717A]">
                  <ArrowUpRight className="h-3 w-3" />
                  {m.delta}
                </p>
              </div>
            ))}
          </div>

          {/* Chart & Pipeline */}
          <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            {/* Revenue Overview Chart */}
            <div
              className={`rounded-xl border p-4 ${
                isDark
                  ? "border-[#27272A] bg-[#0D0D0D]"
                  : "border-[#E5E5E5] bg-[#FAFAFA]"
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-[#71717A]">Revenue overview</p>
                  <p
                    className={`text-[16px] font-semibold ${
                      isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                    }`}
                  >
                    $186,400
                  </p>
                </div>
                <span className="text-[11px] font-medium text-[#71717A]">
                  +14.2%
                </span>
              </div>
              <svg viewBox="0 0 320 90" className="h-24 w-full overflow-visible">
                <path
                  d="M0 72 C45 68, 70 42, 115 48 C155 54, 185 22, 230 28 C265 32, 290 12, 320 8"
                  fill="none"
                  stroke={isDark ? "#F5F5F5" : "#111111"}
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="animate-kairo-chart-draw"
                />
              </svg>
            </div>

            {/* Sales Pipeline */}
            <div
              className={`rounded-xl border p-4 ${
                isDark
                  ? "border-[#27272A] bg-[#0D0D0D]"
                  : "border-[#E5E5E5] bg-[#FAFAFA]"
              }`}
            >
              <p className="text-[11px] text-[#71717A]">Sales pipeline</p>
              <p
                className={`mb-3 text-[16px] font-semibold ${
                  isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                }`}
              >
                $1.28M
              </p>
              <div className="space-y-2.5">
                {PIPELINE_STAGES.map((item) => (
                  <div key={item.stage} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className={isDark ? "text-[#A1A1AA]" : "text-[#52525B]"}>
                        {item.stage}
                      </span>
                      <span className={isDark ? "text-[#F5F5F5]" : "text-[#111111]"}>
                        {item.value}
                      </span>
                    </div>
                    <div
                      className={`h-1.5 w-full overflow-hidden rounded-full ${
                        isDark ? "bg-[#27272A]" : "bg-[#E5E5E5]"
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          isDark ? "bg-[#F5F5F5]" : "bg-[#111111]"
                        }`}
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Activities & Conversion */}
          <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div
              className={`rounded-xl border p-4 ${
                isDark
                  ? "border-[#27272A] bg-[#0D0D0D]"
                  : "border-[#E5E5E5] bg-[#FAFAFA]"
              }`}
            >
              <p className="mb-2.5 text-[11px] font-medium text-[#71717A]">
                Recent activities
              </p>
              <div className="space-y-2">
                {ACTIVITIES.map((act) => (
                  <div
                    key={act.text}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[11.5px] ${
                      isDark
                        ? "border-[#27272A] bg-[#111111] text-[#A1A1AA]"
                        : "border-[#E5E5E5] bg-white text-[#52525B]"
                    }`}
                  >
                    <span className="truncate pr-2">{act.text}</span>
                    <span className="shrink-0 text-[10.5px] text-[#71717A]">
                      {act.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                isDark
                  ? "border-[#27272A] bg-[#0D0D0D]"
                  : "border-[#E5E5E5] bg-[#FAFAFA]"
              }`}
            >
              <div>
                <p className="text-[11px] text-[#71717A]">Conversion metrics</p>
                <p
                  className={`mt-1 text-[22px] font-semibold ${
                    isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                  }`}
                >
                  34%
                </p>
                <p className="text-[11px] text-[#71717A]">Win rate (last 30d)</p>
              </div>
              <div className="mt-4 space-y-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[#71717A]">Lead Sources · Inbound</span>
                  <span className={isDark ? "text-[#F5F5F5]" : "text-[#111111]"}>
                    62%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71717A]">Avg. response time</span>
                  <span className={isDark ? "text-[#F5F5F5]" : "text-[#111111]"}>
                    14m
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


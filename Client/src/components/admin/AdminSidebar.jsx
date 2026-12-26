import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  UserCheck,
  MessageSquare,
  CreditCard,
  BarChart3,
  LifeBuoy,
  Activity,
  ShieldCheck,
  Settings,
  ChevronDown,
  ChevronUp,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";
import { useTheme } from "@/context/Themecontext";

export const NAV_GROUPS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  {
    id: "users",
    label: "User Management",
    icon: Users,
    children: [
      { id: "users-all", label: "All Users" },
      { id: "users-individual", label: "Individual Users" },
      { id: "users-activity", label: "User Activity" },
      { id: "users-suspended", label: "Suspended Accounts" },
    ],
  },
  {
    id: "organizations",
    label: "Organizations",
    icon: Building2,
    children: [
      { id: "orgs-all", label: "All Organizations" },
      { id: "orgs-verification", label: "Verification" },
      { id: "orgs-activity", label: "Organization Activity" },
      { id: "orgs-performance", label: "Performance" },
    ],
  },
  { id: "employees", label: "Employee Monitoring", icon: UserCheck },
  { id: "communications", label: "Communications", icon: MessageSquare },
  {
    id: "billing",
    label: "Subscription & Revenue",
    icon: CreditCard,
    children: [
      { id: "billing-plans", label: "Subscription Plans" },
      { id: "billing-active", label: "Active Subscriptions" },
      { id: "billing-payments", label: "Payments" },
      { id: "billing-transactions", label: "Transactions" },
      { id: "billing-revenue", label: "Revenue Analytics" },
    ],
  },
  { id: "analytics", label: "Platform Analytics", icon: BarChart3 },
  { id: "support", label: "Support Management", icon: LifeBuoy },
  {
    id: "system",
    label: "System Monitoring",
    icon: Activity,
    children: [
      { id: "system-backend", label: "Backend Health" },
      { id: "system-database", label: "Database Monitoring" },
      { id: "system-api", label: "API Monitoring" },
      { id: "system-email", label: "Email Service" },
      { id: "system-storage", label: "Cloud Storage" },
      { id: "system-errors", label: "Error Logs" },
    ],
  },
  {
    id: "security",
    label: "Security & Access",
    icon: ShieldCheck,
    children: [
      { id: "security-logins", label: "Login Activity" },
      { id: "security-failed", label: "Failed Logins" },
      { id: "security-roles", label: "Roles & Permissions" },
      { id: "security-audit", label: "Audit Logs" },
    ],
  },
  { id: "settings", label: "Platform Settings", icon: Settings },
];

export default function AdminSidebar({
  activeView,
  onSelectView,
  mobileOpen,
  onCloseMobile,
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [collapsed, setCollapsed] = useState(false);
  const [tooltip, setTooltip] = useState(null);
  const [expanded, setExpanded] = useState({
    users: true,
  });

  const toggleGroup = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const showTooltip = (e, label) => {
    if (!collapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideTooltip = () => setTooltip(null);

  const renderNav = (isCollapsed = false) => (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div
        className={`flex h-16 shrink-0 items-center justify-between border-b ${
          isCollapsed ? "gap-1.5 px-2" : "px-4"
        } ${isDark ? "border-[#27272A]" : "border-[#E5E5E9]"}`}
      >
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2.5"
          title={isCollapsed ? "KAIRO Super Admin" : undefined}
        >
          <span
            className={`flex shrink-0 items-center justify-center rounded-lg font-bold ${
              isCollapsed ? "h-7 w-7 text-xs" : "h-8 w-8 text-sm"
            } ${
              isDark
                ? "bg-[#F5F5F5] text-[#0D0D0D]"
                : "bg-[#111111] text-white"
            }`}
          >
            K
          </span>
          {!isCollapsed && (
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-[14px] font-semibold tracking-tight">
                KAIRO
              </span>
              <span
                className={`truncate text-[11px] ${
                  isDark ? "text-[#71717A]" : "text-[#66666F]"
                }`}
              >
                Super Admin
              </span>
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => {
            setTooltip(null);
            setCollapsed((prev) => !prev);
          }}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`hidden shrink-0 items-center justify-center rounded-lg border transition-colors lg:flex ${
            isCollapsed ? "h-7 w-7" : "h-8 w-8"
          } ${
            isDark
              ? "border-[#27272A] text-[#A1A1AA] hover:bg-[#161618] hover:text-[#F5F5F5]"
              : "border-[#E5E5E9] text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#111111]"
          }`}
        >
          {isCollapsed ? (
            <ChevronsRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronsLeft className="h-4 w-4" />
          )}
        </button>

        {!isCollapsed && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-1 text-[#71717A] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation */}
      <nav
        className={`min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden ${
          isCollapsed ? "px-2 py-3" : "p-3"
        }`}
      >
        {NAV_GROUPS.map((group) => {
          const Icon = group.icon;
          const hasChildren = Boolean(group.children?.length);
          const isOpen = expanded[group.id];
          const isActive =
            activeView === group.id ||
            group.children?.some((c) => c.id === activeView);

          return (
            <div key={group.id}>
              <button
                type="button"
                aria-label={group.label}
                onMouseEnter={(e) => showTooltip(e, group.label)}
                onMouseLeave={hideTooltip}
                onFocus={(e) => showTooltip(e, group.label)}
                onBlur={hideTooltip}
                onClick={() => {
                  if (isCollapsed) {
                    if (hasChildren) {
                      onSelectView(group.children[0].id);
                      setExpanded((prev) => ({ ...prev, [group.id]: true }));
                    } else {
                      onSelectView(group.id);
                    }
                    return;
                  }
                  if (hasChildren) {
                    toggleGroup(group.id);
                    if (!isActive) onSelectView(group.children[0].id);
                  } else {
                    onSelectView(group.id);
                    onCloseMobile();
                  }
                }}
                className={`flex w-full items-center rounded-lg text-[13px] font-medium transition-colors ${
                  isCollapsed
                    ? "h-10 justify-center px-0"
                    : "justify-between px-3 py-2"
                } ${
                  isActive
                    ? isDark
                      ? "bg-[#161618] text-[#F5F5F5]"
                      : "bg-[#F4F4F5] text-[#111111]"
                    : isDark
                      ? "text-[#A1A1AA] hover:bg-[#161618]/60 hover:text-[#F5F5F5]"
                      : "text-[#52525B] hover:bg-[#F4F4F5]/70 hover:text-[#111111]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!isCollapsed && (
                    <span className="truncate">{group.label}</span>
                  )}
                </span>
                {!isCollapsed &&
                  hasChildren &&
                  (isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                  ))}
              </button>

              {!isCollapsed && hasChildren && isOpen && (
                <div
                  className={`ml-5 mt-1 space-y-0.5 border-l pl-3 ${
                    isDark ? "border-[#27272A]" : "border-[#E5E5E9]"
                  }`}
                >
                  {group.children.map((child) => {
                    const activeChild = activeView === child.id;
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => {
                          onSelectView(child.id);
                          onCloseMobile();
                        }}
                        className={`relative block w-full rounded-md px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                          activeChild
                            ? isDark
                              ? "bg-[#1F1F23] font-medium text-[#F5F5F5]"
                              : "bg-[#F4F4F5] font-medium text-[#111111]"
                            : isDark
                              ? "text-[#71717A] hover:text-[#F5F5F5]"
                              : "text-[#66666F] hover:text-[#111111]"
                        }`}
                      >
                        {activeChild && (
                          <span
                            className={`absolute -left-3 top-1/2 h-px w-3 -translate-y-1/2 ${
                              isDark ? "bg-[#F5F5F5]" : "bg-[#111111]"
                            }`}
                          />
                        )}
                        <span className="truncate">{child.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Admin Profile Footer */}
      <div
        className={`flex shrink-0 items-center border-t ${
          isCollapsed ? "justify-center p-3" : "gap-3 px-4 py-3"
        } ${isDark ? "border-[#27272A]" : "border-[#E5E5E9]"}`}
        onMouseEnter={(e) => showTooltip(e, "Riya Iyer · Super Admin")}
        onMouseLeave={hideTooltip}
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${
            isDark
              ? "border-[#27272A] bg-[#161618] text-[#F5F5F5]"
              : "border-[#E5E5E9] bg-[#F4F4F5] text-[#111111]"
          }`}
        >
          RI
        </div>
        {!isCollapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-medium">Riya Iyer</p>
            <p
              className={`truncate text-[11px] ${
                isDark ? "text-[#71717A]" : "text-[#66666F]"
              }`}
            >
              Super Admin
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden h-screen shrink-0 overflow-hidden border-r transition-[width] duration-200 ease-in-out lg:flex lg:flex-col ${
          collapsed ? "w-[80px]" : "w-64"
        } ${
          isDark
            ? "border-[#27272A] bg-[#0D0D0D]"
            : "border-[#E5E5E9] bg-white"
        }`}
      >
        {renderNav(collapsed)}
      </aside>

      {/* Fixed Tooltip for Collapsed Icons */}
      {collapsed && tooltip && (
        <div
          style={{ top: tooltip.top, left: tooltip.left }}
          className={`pointer-events-none fixed z-[60] -translate-y-1/2 whitespace-nowrap rounded-md border px-2.5 py-1 text-[12px] font-medium shadow-md ${
            isDark
              ? "border-[#27272A] bg-[#18181B] text-[#F5F5F5]"
              : "border-[#E5E5E9] bg-white text-[#111111]"
          }`}
        >
          {tooltip.label}
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-50 flex bg-black/50 lg:hidden"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className={`h-full w-64 border-r ${
              isDark
                ? "border-[#27272A] bg-[#0D0D0D]"
                : "border-[#E5E5E9] bg-white"
            }`}
          >
            {renderNav(false)}
          </aside>
        </div>
      )}
    </>
  );
}


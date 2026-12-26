import React, { useState } from "react";
import { Menu, Bell, LogOut } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "@/context/Themecontext";
import { RECENT_ACTIVITIES } from "@/data/superAdminMockData";

export default function AdminTopbar({
  breadcrumb,
  onOpenMobile,
  onLogout,
  isLoggingOut,
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header
      className={`sticky top-0 z-30 flex h-16 items-center justify-between border-b px-4 sm:px-6 ${
        isDark
          ? "border-[#27272A] bg-[#0D0D0D]/90 backdrop-blur-md"
          : "border-[#E5E5E9] bg-white/90 backdrop-blur-md"
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open menu"
          className={`flex h-9 w-9 items-center justify-center rounded-lg border lg:hidden ${
            isDark
              ? "border-[#27272A] bg-[#161618] text-[#F5F5F5]"
              : "border-[#E5E5E9] bg-white text-[#111111]"
          }`}
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="text-[13px]">
          <span className="text-[#71717A]">Super Admin</span>
          <span className="mx-2 text-[#71717A]">/</span>
          <span className="font-semibold">{breadcrumb}</span>
        </div>
        <span
          className={`hidden rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium sm:inline-flex ${
            isDark
              ? "border-[#27272A] bg-[#161618] text-[#A1A1AA]"
              : "border-[#E5E5E9] bg-[#FAFAFA] text-[#52525B]"
          }`}
        >
          Sample Data
        </span>
      </div>

      <div className="relative flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setNotifOpen((p) => !p)}
          aria-label="Notifications"
          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
            isDark
              ? "border-[#27272A] bg-[#161618] text-[#A1A1AA] hover:text-[#F5F5F5]"
              : "border-[#E5E5E9] bg-white text-[#52525B] hover:text-[#111111]"
          }`}
        >
          <Bell className="h-4 w-4" />
        </button>

        {notifOpen && (
          <div
            className={`absolute right-0 top-12 w-72 rounded-xl border p-3 shadow-xl ${
              isDark
                ? "border-[#27272A] bg-[#111111]"
                : "border-[#E5E5E9] bg-white"
            }`}
          >
            <p className="mb-2 text-[12px] font-semibold">Recent Alerts</p>
            <div className="space-y-2">
              {RECENT_ACTIVITIES.slice(0, 3).map((a) => (
                <div key={a.id} className="text-[12px]">
                  <p className="leading-snug">{a.action}</p>
                  <p className="text-[11px] text-[#71717A]">{a.time}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <ThemeToggle />

        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[12.5px] font-medium transition-colors ${
            isDark
              ? "border-[#27272A] bg-[#161618] text-[#F5F5F5] hover:bg-[#1F1F23]"
              : "border-[#E5E5E9] bg-white text-[#111111] hover:bg-[#F4F4F5]"
          }`}
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {isLoggingOut ? "Signing out..." : "Logout"}
          </span>
        </button>
      </div>
    </header>
  );
}


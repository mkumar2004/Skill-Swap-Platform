import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { LogOut } from "lucide-react";
import KairoLogo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "@/context/Themecontext";
import { useLogoutMutation } from "@/management/api/authApi";
import { baseApi } from "@/management/api/baseApi";
import { logoutSuccess } from "@/management/slices/authSlice";

export default function PortalShell({ title, subtitle }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, accountType, role, organization } = useSelector(
    (state) => state.auth
  );
  const [logoutMutation, { isLoading }] = useLogoutMutation();

  const handleLogout = async () => {
    try {
      await logoutMutation().unwrap();
    } catch {
      // Clear local auth state even if network request fails
    } finally {
      dispatch(logoutSuccess());
      dispatch(baseApi.util.resetApiState());
      navigate("/", { replace: true });
    }
  };

  return (
    <div
      className={`min-h-screen w-full transition-colors duration-300 ${
        isDark ? "bg-[#090909] text-[#F5F5F5]" : "bg-[#FAFAFA] text-[#111111]"
      }`}
    >
      <header
        className={`border-b px-6 py-4 ${
          isDark ? "border-[#27272A] bg-[#0D0D0D]" : "border-[#E5E5E9] bg-white"
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <KairoLogo
              variant="icon"
              className={`h-7 w-7 rounded-lg ${isDark ? "" : "invert"}`}
            />
            <span className="text-[15px] font-semibold tracking-tight">
              Kairo
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoading}
              className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-[13px] font-medium transition-colors ${
                isDark
                  ? "border-[#27272A] bg-[#161618] text-[#F5F5F5] hover:bg-[#1F1F23]"
                  : "border-[#E5E5E9] bg-white text-[#111111] hover:bg-[#F4F4F5]"
              }`}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isLoading ? "Signing out..." : "Logout"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-12">
        <div
          className={`rounded-2xl border p-8 ${
            isDark
              ? "border-[#27272A] bg-[#111111]"
              : "border-[#E5E5E9] bg-white"
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#71717A]">
            {accountType || "ACCOUNT"} · {role || "USER"}
          </p>
          <h1 className="mt-2 text-[28px] font-semibold tracking-tight">
            {title}
          </h1>
          <p
            className={`mt-2 text-[14px] ${
              isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
            }`}
          >
            Welcome, {user?.fullName || user?.name || user?.email}. {subtitle}
          </p>
          {organization?.name && (
            <p
              className={`mt-4 inline-block rounded-lg border px-3 py-1.5 text-[12.5px] ${
                isDark
                  ? "border-[#27272A] bg-[#161618] text-[#A1A1AA]"
                  : "border-[#E5E5E9] bg-[#FAFAFA] text-[#52525B]"
              }`}
            >
              Organization: <strong className={isDark ? "text-white" : "text-black"}>{organization.name}</strong>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}


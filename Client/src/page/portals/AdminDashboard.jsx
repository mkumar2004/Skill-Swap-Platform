import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useTheme } from "@/context/Themecontext";
import { useLogoutMutation } from "@/management/api/authApi";
import { baseApi } from "@/management/api/baseApi";
import { logoutSuccess } from "@/management/slices/authSlice";
import AdminSidebar, { NAV_GROUPS } from "@/components/admin/AdminSidebar";
import AdminTopbar from "@/components/admin/AdminTopbar";
import AdminViews from "@/components/admin/AdminViews";

function getBreadcrumb(viewId) {
  for (const g of NAV_GROUPS) {
    if (g.id === viewId) return g.label;
    const child = g.children?.find((c) => c.id === viewId);
    if (child) return `${g.label} / ${child.label}`;
  }
  return "Overview";
}

export default function AdminDashboard() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation();

  const [activeView, setActiveView] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logoutMutation().unwrap();
    } catch {
      // Clear local auth state even if request fails
    } finally {
      dispatch(logoutSuccess());
      dispatch(baseApi.util.resetApiState());
      navigate("/", { replace: true });
    }
  };

  return (
    <div
      className={`flex h-screen w-full overflow-hidden transition-colors duration-300 ${
        isDark ? "bg-[#080808] text-[#F5F5F5]" : "bg-[#FAFAFA] text-[#111111]"
      }`}
    >
      <AdminSidebar
        activeView={activeView}
        onSelectView={setActiveView}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <AdminTopbar
          breadcrumb={getBreadcrumb(activeView)}
          onOpenMobile={() => setMobileOpen(true)}
          onLogout={handleLogout}
          isLoggingOut={isLoggingOut}
        />

        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8">
          <AdminViews activeView={activeView} onNavigate={setActiveView} />
        </main>
      </div>
    </div>
  );
}

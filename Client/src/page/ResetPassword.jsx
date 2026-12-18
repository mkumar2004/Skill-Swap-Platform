import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle2 } from "lucide-react";
import KairoLogo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "../context/Themecontext";
import { useResetPasswordMutation } from "@/management/api/authApi";

export default function ResetPassword() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [resetPassword, { isLoading: isSubmitting }] =
    useResetPasswordMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!token) {
      setErrorMessage("Missing or invalid reset token.");
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }
    if (
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      setErrorMessage(
        "Password must include uppercase, lowercase, and a number."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    try {
      await resetPassword({ token, newPassword }).unwrap();
      setIsSuccess(true);
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      setErrorMessage(
        err?.data?.message || "Invalid or expired reset token."
      );
    }
  };

  return (
    <main
      className={`relative flex min-h-screen w-full items-center justify-center overflow-x-hidden px-5 py-10 transition-colors duration-300 ${
        isDark ? "bg-[#090909] text-[#F5F5F5]" : "bg-[#FAFAFA] text-[#111111]"
      }`}
    >
      <div className="absolute left-6 top-6 flex items-center gap-2.5">
        <KairoLogo
          variant="icon"
          className={`h-7 w-7 rounded-lg ${isDark ? "" : "invert"}`}
        />
        <span className="text-[15px] font-semibold tracking-tight">Kairo</span>
      </div>

      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>

      <div
        className={`animate-kairo-fade-scale w-full max-w-[420px] rounded-2xl border p-8 shadow-xl transition-colors duration-300 ${
          isDark
            ? "border-[#27272A] bg-[#111111]"
            : "border-[#E5E5E9] bg-white"
        }`}
      >
        <div
          className={`mb-6 flex h-10 w-10 items-center justify-center rounded-xl border ${
            isDark
              ? "border-[#27272A] bg-[#18181B] text-[#F5F5F5]"
              : "border-[#E5E5E9] bg-[#FAFAFA] text-[#111111]"
          }`}
        >
          <Lock className="h-4 w-4 stroke-[1.75]" />
        </div>

        <h1 className="text-[22px] font-semibold tracking-tight">
          Set new password
        </h1>
        <p
          className={`mt-2 text-[13.5px] leading-relaxed ${
            isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
          }`}
        >
          Enter a strong new password for your Kairo account.
        </p>

        {!token && !errorMessage && (
          <div
            role="alert"
            className={`mt-5 rounded-xl border px-3.5 py-2.5 text-[12.5px] ${
              isDark
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            Missing or invalid reset token. Please request a new password reset
            link.
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className={`mt-5 rounded-xl border px-3.5 py-2.5 text-[12.5px] ${
              isDark
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {errorMessage}
          </div>
        )}

        {isSuccess ? (
          <div
            className={`mt-6 rounded-xl border p-4 text-[13px] ${
              isDark
                ? "border-[#27272A] bg-[#161618]"
                : "border-[#E5E5E9] bg-[#FAFAFA]"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <div>
                <p className="font-medium">Password reset successful</p>
                <p
                  className={`mt-1 text-[12.5px] ${
                    isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
                  }`}
                >
                  Redirecting you to sign in...
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="block text-[12.5px] font-medium"
              >
                New password
              </label>
              <div className="relative flex items-center">
                <Lock
                  className={`pointer-events-none absolute left-3.5 h-4 w-4 ${
                    isDark ? "text-zinc-500" : "text-[#55555F]"
                  }`}
                />
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={`h-11 w-full rounded-xl border pl-10 pr-10 text-[13.5px] outline-none transition-colors ${
                    isDark
                      ? "border-[#27272A] bg-[#161618] text-[#F5F5F5] placeholder:text-zinc-500 focus:border-white/25"
                      : "border-[#E5E5E9] bg-white text-[#111111] placeholder:text-[#66666F]/70 focus:border-[#111111]/30"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={`absolute right-3 ${
                    isDark
                      ? "text-zinc-500 hover:text-zinc-300"
                      : "text-[#55555F] hover:text-[#111111]"
                  }`}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-new-password"
                className="block text-[12.5px] font-medium"
              >
                Confirm new password
              </label>
              <div className="relative flex items-center">
                <Lock
                  className={`pointer-events-none absolute left-3.5 h-4 w-4 ${
                    isDark ? "text-zinc-500" : "text-[#55555F]"
                  }`}
                />
                <input
                  id="confirm-new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your new password"
                  className={`h-11 w-full rounded-xl border pl-10 pr-3.5 text-[13.5px] outline-none transition-colors ${
                    isDark
                      ? "border-[#27272A] bg-[#161618] text-[#F5F5F5] placeholder:text-zinc-500 focus:border-white/25"
                      : "border-[#E5E5E9] bg-white text-[#111111] placeholder:text-[#66666F]/70 focus:border-[#111111]/30"
                  }`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex h-11 w-full items-center justify-center rounded-xl text-[14px] font-medium shadow-sm transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 ${
                isDark
                  ? "bg-gradient-to-b from-white to-zinc-200 text-black hover:from-zinc-100 hover:to-zinc-300"
                  : "bg-gradient-to-b from-[#242424] to-[#050505] text-white hover:from-[#2e2e2e] hover:to-[#111111]"
              }`}
            >
              {isSubmitting ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        )}

        <div className="mt-6 flex justify-center">
          <Link
            to="/login"
            className={`group flex items-center gap-1.5 text-[12.5px] font-medium transition-colors ${
              isDark
                ? "text-[#A1A1AA] hover:text-[#F5F5F5]"
                : "text-[#66666F] hover:text-[#111111]"
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span>Back to sign in</span>
          </Link>
        </div>
      </div>
    </main>
  );
}


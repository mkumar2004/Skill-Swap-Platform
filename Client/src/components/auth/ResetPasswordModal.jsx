import React, { useState, useEffect } from "react";
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useTheme } from "../../context/Themecontext";
import { useResetPasswordMutation } from "@/management/api/authApi";

export default function ResetPasswordModal({ isOpen, onClose, token = "" }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [resetPassword, { isLoading: isSubmitting }] =
    useResetPasswordMutation();

  useEffect(() => {
    if (isOpen) {
      setNewPassword("");
      setConfirmPassword("");
      setErrorMessage("");
      setIsSuccess(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
        onClose();
      }, 1500);
    } catch (err) {
      setErrorMessage(err?.data?.message || "Failed to reset password.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-password-title"
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm transition-colors duration-300 ${
        isDark ? "bg-black/75" : "bg-black/35"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`animate-kairo-fade-scale w-full max-w-[420px] rounded-2xl border p-8 shadow-2xl transition-colors duration-300 ${
          isDark
            ? "border-[#27272A] bg-[#111111] text-[#F5F5F5]"
            : "border-[#E5E5E9] bg-white text-[#111111]"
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

        <h2
          id="reset-password-title"
          className="text-[22px] font-semibold tracking-tight"
        >
          Set new password
        </h2>
        <p
          className={`mt-2 text-[13.5px] leading-relaxed ${
            isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
          }`}
        >
          Enter a strong new password for your Kairo account.
        </p>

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
                  You can now sign in with your new password.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="modal-new-password"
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
                  id="modal-new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={`h-[50px] w-full rounded-xl border pl-10 pr-10 text-[13.5px] outline-none transition-colors ${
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
                htmlFor="modal-confirm-password"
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
                  id="modal-confirm-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your new password"
                  className={`h-[50px] w-full rounded-xl border pl-10 pr-3.5 text-[13.5px] outline-none transition-colors ${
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
              className={`flex h-[48px] w-full items-center justify-center rounded-xl text-[14px] font-medium shadow-sm transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 ${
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
          <button
            type="button"
            onClick={onClose}
            className={`group flex items-center gap-1.5 text-[12.5px] font-medium transition-colors ${
              isDark
                ? "text-[#A1A1AA] hover:text-[#F5F5F5]"
                : "text-[#66666F] hover:text-[#111111]"
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span>Back to sign in</span>
          </button>
        </div>
      </div>
    </div>
  );
}


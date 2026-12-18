import React, { useState, useEffect } from "react";
import { KeyRound, Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useTheme } from "../../context/Themecontext";
import { useForgotPasswordMutation } from "@/management/api/authApi";

export default function ForgotPasswordModal({ isOpen, onClose, initialEmail = "" }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [email, setEmail] = useState(initialEmail);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSent, setIsSent] = useState(false);
  const [forgotPassword, { isLoading: isSubmitting }] =
    useForgotPasswordMutation();

  useEffect(() => {
    if (isOpen) {
      setEmail(initialEmail);
      setIsSent(false);
    }
  }, [isOpen, initialEmail]);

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
    try {
      await forgotPassword({ email }).unwrap();
      setIsSent(true);
    } catch (err) {
      setErrorMessage(err?.data?.message || "Failed to send reset link.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-password-title"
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
        {/* Top-left key icon container */}
        <div
          className={`mb-6 flex h-10 w-10 items-center justify-center rounded-xl border transition-colors duration-300 ${
            isDark
              ? "border-[#27272A] bg-[#18181B] text-[#F5F5F5]"
              : "border-[#E5E5E9] bg-[#FAFAFA] text-[#111111]"
          }`}
        >
          <KeyRound className="h-4 w-4 stroke-[1.75]" />
        </div>

        {/* Heading & subtitle */}
        <h2
          id="forgot-password-title"
          className={`text-[22px] font-semibold tracking-tight transition-colors duration-300 ${
            isDark ? "text-[#F5F5F5]" : "text-[#111111]"
          }`}
        >
          Reset your password
        </h2>
        <p
          className={`mt-2 text-[13.5px] leading-relaxed transition-colors duration-300 ${
            isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
          }`}
        >
          Enter the email on your account and we&apos;ll send you a link to choose a new password.
        </p>

        {isSent ? (
          <div
            className={`mt-6 rounded-xl border p-4 text-[13px] transition-colors duration-300 ${
              isDark
                ? "border-[#27272A] bg-[#161618] text-[#F5F5F5]"
                : "border-[#E5E5E9] bg-[#FAFAFA] text-[#111111]"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <div>
                <p className="font-medium">Reset link sent</p>
                <p
                  className={`mt-1 text-[12.5px] ${
                    isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
                  }`}
                >
                  Check <span className="font-medium">{email}</span> for instructions to reset your password.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="reset-email"
                className={`block text-[12.5px] font-medium transition-colors duration-300 ${
                  isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                }`}
              >
                Work email
              </label>
              <div className="relative flex items-center">
                <Mail
                  className={`pointer-events-none absolute left-3.5 h-4 w-4 transition-colors duration-300 ${
                    isDark ? "text-zinc-500" : "text-[#55555F]"
                  }`}
                />
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className={`h-[50px] w-full rounded-xl border pl-10 pr-3.5 text-[13.5px] outline-none transition-colors duration-300 ${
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
              className={`flex h-[48px] w-full items-center justify-center rounded-xl text-[14px] font-medium shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 ${
                isDark
                  ? "bg-gradient-to-b from-white to-zinc-200 text-black hover:from-zinc-100 hover:to-zinc-300"
                  : "bg-gradient-to-b from-[#242424] to-[#050505] text-white hover:from-[#2e2e2e] hover:to-[#111111]"
              }`}
            >
              {isSubmitting ? "Sending..." : "Send reset link"}
            </button>
          </form>
        )}

        {/* Back to sign in */}
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onClose}
            className={`group flex items-center gap-1.5 text-[12.5px] font-medium transition-colors duration-300 ${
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


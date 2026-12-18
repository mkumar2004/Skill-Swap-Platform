import React, { useState, useEffect } from "react";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useTheme } from "../../context/Themecontext";
import {
  useVerifyEmailMutation,
  useResendVerificationMutation,
} from "@/management/api/authApi";

export default function VerifyEmailModal({
  isOpen,
  onClose,
  email,
  onVerified,
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [otp, setOtp] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const [verifyEmail, { isLoading: isVerifying }] = useVerifyEmailMutation();
  const [resendVerification, { isLoading: isResending }] =
    useResendVerificationMutation();

  useEffect(() => {
    if (isOpen) {
      setOtp("");
      setErrorMessage("");
      setInfoMessage("");
      setIsSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleVerify = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setInfoMessage("");

    try {
      const res = await verifyEmail({ email, otp: otp.trim() }).unwrap();
      setIsSuccess(true);
      setTimeout(() => {
        onVerified?.(res);
      }, 1000);
    } catch (err) {
      setErrorMessage(
        err?.data?.message || "Invalid or expired verification code."
      );
    }
  };

  const handleResend = async () => {
    setErrorMessage("");
    setInfoMessage("");
    try {
      const res = await resendVerification({ email }).unwrap();
      setInfoMessage(res?.message || "A new verification code has been sent.");
    } catch (err) {
      setErrorMessage(
        err?.data?.message || "Please wait before requesting a new code."
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-email-title"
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
          <Mail className="h-4 w-4 stroke-[1.75]" />
        </div>

        <h2
          id="verify-email-title"
          className="text-[22px] font-semibold tracking-tight"
        >
          Verify your email
        </h2>
        <p
          className={`mt-2 text-[13.5px] leading-relaxed ${
            isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
          }`}
        >
          We sent a 6-digit verification code to{" "}
          <span className="font-medium">{email}</span>.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-[12.5px] ${
              isDark
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-[12.5px] ${
              isDark
                ? "border-[#27272A] bg-[#161618] text-[#F5F5F5]"
                : "border-[#E5E5E9] bg-[#FAFAFA] text-[#111111]"
            }`}
          >
            {infoMessage}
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
              <p className="font-medium">Email verified! Redirecting...</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="otp-input"
                className="block text-[12.5px] font-medium"
              >
                6-digit verification code
              </label>
              <input
                id="otp-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                autoFocus
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className={`h-[50px] w-full rounded-xl border px-4 text-center text-[18px] font-semibold tracking-[0.35em] outline-none transition-colors ${
                  isDark
                    ? "border-[#27272A] bg-[#161618] text-[#F5F5F5] placeholder:text-zinc-600 focus:border-white/25"
                    : "border-[#E5E5E9] bg-white text-[#111111] placeholder:text-zinc-400 focus:border-[#111111]/30"
                }`}
              />
            </div>

            <button
              type="submit"
              disabled={isVerifying || otp.length !== 6}
              className={`flex h-[48px] w-full items-center justify-center rounded-xl text-[14px] font-medium shadow-sm transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 ${
                isDark
                  ? "bg-gradient-to-b from-white to-zinc-200 text-black hover:from-zinc-100 hover:to-zinc-300"
                  : "bg-gradient-to-b from-[#242424] to-[#050505] text-white hover:from-[#2e2e2e] hover:to-[#111111]"
              }`}
            >
              {isVerifying ? "Verifying..." : "Verify email"}
            </button>

            <div className="flex items-center justify-between pt-1 text-[12.5px]">
              <button
                type="button"
                onClick={onClose}
                className={`flex items-center gap-1 ${
                  isDark
                    ? "text-[#A1A1AA] hover:text-[#F5F5F5]"
                    : "text-[#66666F] hover:text-[#111111]"
                }`}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending}
                className={`font-medium underline underline-offset-4 ${
                  isDark
                    ? "text-[#F5F5F5] hover:text-zinc-300"
                    : "text-[#111111] hover:text-[#55555F]"
                }`}
              >
                {isResending ? "Sending..." : "Resend code"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}


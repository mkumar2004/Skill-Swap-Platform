import React, { useState, useEffect, useRef } from "react";
import { ShieldCheck, CheckCircle2 } from "lucide-react";
import { useTheme } from "../../context/Themecontext";
import {
  useVerifySuperAdminOtpMutation,
  useResendSuperAdminOtpMutation,
} from "@/management/api/authApi";

function maskEmail(email) {
  const [local, domain] = String(email || "").split("@");
  if (!local || !domain) return email;
  const visible = local.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

function formatTimer(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function SuperAdminOtpModal({
  isOpen,
  email,
  onVerified,
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const inputRefs = useRef([]);
  const [verifyOtp, { isLoading: isVerifying }] =
    useVerifySuperAdminOtpMutation();
  const [resendOtp, { isLoading: isResending }] =
    useResendSuperAdminOtpMutation();

  useEffect(() => {
    if (isOpen) {
      setDigits(["", "", "", "", "", ""]);
      setSecondsLeft(300);
      setErrorMessage("");
      setInfoMessage("");
      setIsSuccess(false);
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || secondsLeft <= 0 || isSuccess) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [isOpen, secondsLeft, isSuccess]);

  if (!isOpen) return null;

  const otpValue = digits.join("");

  const handleChange = (index, value) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      pasted.forEach((d, i) => {
        next[i] = d;
      });
      setDigits(next);
      const focusIdx = Math.min(pasted.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData("text") || "")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((d, i) => {
      next[i] = d;
    });
    setDigits(next);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (otpValue.length !== 6 || isVerifying) return;
    setErrorMessage("");
    setInfoMessage("");

    try {
      const res = await verifyOtp({ email, otp: otpValue }).unwrap();
      setIsSuccess(true);
      setTimeout(() => {
        onVerified?.(res?.data || res);
      }, 600);
    } catch (err) {
      setErrorMessage(
        err?.data?.message || "Invalid or expired verification code."
      );
      setDigits(["", "", "", "", "", ""]);
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    }
  };

  const handleResend = async () => {
    if (isResending) return;
    setErrorMessage("");
    setInfoMessage("");
    try {
      const res = await resendOtp({ email }).unwrap();
      setSecondsLeft(300);
      setDigits(["", "", "", "", "", ""]);
      setInfoMessage(res?.message || "A new verification code has been sent.");
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch (err) {
      setErrorMessage(
        err?.data?.message || "Failed to resend verification code."
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="super-admin-otp-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm transition-colors duration-300 ${
        isDark ? "bg-black/80" : "bg-black/40"
      }`}
    >
      <div
        className={`animate-kairo-fade-scale w-full max-w-[440px] rounded-2xl border p-8 shadow-2xl transition-colors duration-300 ${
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
          <ShieldCheck className="h-4 w-4 stroke-[1.75]" />
        </div>

        <h2
          id="super-admin-otp-title"
          className="text-[22px] font-semibold tracking-tight"
        >
          Verify Your Identity
        </h2>
        <p
          className={`mt-2 text-[13.5px] leading-relaxed ${
            isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
          }`}
        >
          A verification code has been sent to your registered Super Admin email{" "}
          <span className="font-medium">{maskEmail(email)}</span>.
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
              <p className="font-medium">
                Identity verified. Redirecting to Super Admin Dashboard...
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div
              className="flex justify-between gap-2"
              onPaste={handlePaste}
            >
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  aria-label={`OTP digit ${index + 1}`}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className={`h-12 w-12 rounded-xl border text-center text-[18px] font-semibold outline-none transition-colors ${
                    isDark
                      ? "border-[#27272A] bg-[#161618] text-[#F5F5F5] focus:border-white/40"
                      : "border-[#E5E5E9] bg-white text-[#111111] focus:border-[#111111]/40"
                  }`}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={isVerifying || otpValue.length !== 6}
              className={`flex h-[48px] w-full items-center justify-center rounded-xl text-[14px] font-medium shadow-sm transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 ${
                isDark
                  ? "bg-gradient-to-b from-white to-zinc-200 text-black hover:from-zinc-100 hover:to-zinc-300"
                  : "bg-gradient-to-b from-[#242424] to-[#050505] text-white hover:from-[#2e2e2e] hover:to-[#111111]"
              }`}
            >
              {isVerifying ? "Verifying..." : "Verify OTP"}
            </button>

            <div className="flex items-center justify-between text-[12.5px]">
              <span
                className={isDark ? "text-[#A1A1AA]" : "text-[#66666F]"}
              >
                {secondsLeft > 0
                  ? `Expires in ${formatTimer(secondsLeft)}`
                  : "Code expired"}
              </span>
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
                {isResending ? "Sending..." : "Resend OTP"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}


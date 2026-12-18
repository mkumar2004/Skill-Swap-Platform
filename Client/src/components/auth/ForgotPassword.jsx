import React, { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import KairoLogo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "../../context/Themecontext";

export default function ForgotPassword() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      setSuccessMessage(
        "If an account exists with this email, password reset instructions have been sent."
      );
    }, 300);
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
          <KeyRound className="h-4 w-4 stroke-[1.75]" />
        </div>

        <h1 className="text-[22px] font-semibold tracking-tight">
          Reset your password
        </h1>
        <p
          className={`mt-2 text-[13.5px] leading-relaxed ${
            isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
          }`}
        >
          Enter the email on your account and we&apos;ll send you a link to
          choose a new password.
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

        {successMessage ? (
          <div
            className={`mt-6 rounded-xl border p-4 text-[13px] ${
              isDark
                ? "border-[#27272A] bg-[#161618]"
                : "border-[#E5E5E9] bg-[#FAFAFA]"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <p className="leading-relaxed">{successMessage}</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="forgot-email"
                className="block text-[12.5px] font-medium"
              >
                Work email
              </label>
              <div className="relative flex items-center">
                <Mail
                  className={`pointer-events-none absolute left-3.5 h-4 w-4 ${
                    isDark ? "text-zinc-500" : "text-[#55555F]"
                  }`}
                />
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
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
              {isSubmitting ? "Sending..." : "Send Reset Link"}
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


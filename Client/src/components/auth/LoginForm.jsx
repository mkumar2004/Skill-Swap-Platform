import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, Check } from "lucide-react";
import KairoLogo from "@/components/ui/Logo";
import ForgotPasswordModal from "@/components/auth/ForgotPasswordModal";
import ResetPasswordModal from "@/components/auth/ResetPasswordModal";
import SuperAdminOtpModal from "@/components/auth/SuperAdminOtpModal";
import { useTheme } from "../../context/Themecontext";
import {
  useLoginMutation,
  useCheckSuperAdminEmailMutation,
  useResendSuperAdminOtpMutation,
} from "@/management/api/authApi";
import { setCredentials } from "@/management/slices/authSlice";

export default function LoginForm() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(Boolean(resetToken));
  const [isSuperAdminOtpOpen, setIsSuperAdminOtpOpen] = useState(false);
  const [superAdminEmail, setSuperAdminEmail] = useState("");
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  const [login, { isLoading: isLoggingIn }] = useLoginMutation();
  const [checkSuperAdminEmail] = useCheckSuperAdminEmailMutation();
  const [sendSuperAdminOtp, { isLoading: isSendingOtp }] =
    useResendSuperAdminOtpMutation();
  const isSubmitting = isLoggingIn || isSendingOtp;

  useEffect(() => {
    if (resetToken) setIsResetOpen(true);
  }, [resetToken]);

  const handleEmailBlur = async () => {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setIsSuperAdmin(false);
      return;
    }
    try {
      const res = await checkSuperAdminEmail({ email: trimmed }).unwrap();
      setIsSuperAdmin(Boolean(res?.data?.isSuperAdmin));
    } catch {
      setIsSuperAdmin(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    try {
      if (isSuperAdmin) {
        await sendSuperAdminOtp({ email: email.trim() }).unwrap();
        setSuperAdminEmail(email.trim());
        setIsSuperAdminOtpOpen(true);
        return;
      }

      const res = await login({ email, password }).unwrap();
      const payload = res?.data || res;

      if (payload?.requiresOtp) {
        setSuperAdminEmail(payload.email || email.trim());
        setIsSuperAdminOtpOpen(true);
        return;
      }

      dispatch(setCredentials(payload));
      const target = payload?.redirectTo || "/individual/dashboard";
      navigate(target, { replace: true });
    } catch (err) {
      setErrorMessage(
        err?.data?.message ||
          (err?.status === "FETCH_ERROR"
            ? "Unable to connect to the server. Please check your connection or CORS settings."
            : isSuperAdmin
              ? "Failed to send Super Admin verification code."
              : "Invalid email or password. Please try again.")
      );
    }
  };

  return (
    <div className="w-full max-w-[455px]">
      {/* Logo container */}
      <div
        className={`animate-kairo-fade-scale mx-auto mb-7 flex h-14 w-14 items-center justify-center rounded-2xl border transition-all duration-300 hover:scale-105 ${
          isDark
            ? "border-white/10 bg-[#141414] shadow-[0_0_20px_rgba(255,255,255,0.03)]"
            : "border-[#E5E5E9] bg-white shadow-sm"
        }`}
      >
        <KairoLogo variant="icon" className={`h-8 w-8 rounded-lg transition-all duration-300 ${isDark ? "" : "invert"}`} />
      </div>

      {/* Heading & subtitle */}
      <div className="text-center">
        <h2
          style={{ animationDelay: "90ms" }}
          className={`animate-kairo-fade-up text-[26px] font-semibold tracking-tight transition-colors duration-300 ${
            isDark ? "text-white" : "text-[#111111]"
          }`}
        >
          Welcome back
        </h2>
        <p
          style={{ animationDelay: "180ms" }}
          className={`animate-kairo-fade-up mt-2 text-[13.5px] transition-colors duration-300 ${
            isDark ? "text-zinc-400" : "text-[#66666F]"
          }`}
        >
          Sign in to continue to your workspaces.
        </p>
      </div>

      {/* Form */}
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
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {/* Work email */}
        <div
          style={{ animationDelay: "260ms" }}
          className="animate-kairo-fade-in space-y-1.5"
        >
          <label
            htmlFor="email"
            className={`block text-[12.5px] font-medium transition-colors duration-300 ${
              isDark ? "text-zinc-200" : "text-[#111111]"
            }`}
          >
            Work email
          </label>
          <div className="relative flex items-center">
            <Mail className={`pointer-events-none absolute left-3.5 h-4 w-4 transition-colors duration-300 ${isDark ? "text-zinc-500" : "text-[#55555F]"}`} />
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (isSuperAdmin) setIsSuperAdmin(false);
              }}
              onBlur={handleEmailBlur}
              placeholder="you@company.com"
              className={`h-[53px] w-full rounded-xl border pl-10 pr-3.5 text-[13.5px] outline-none transition-colors duration-300 ${
                isDark
                  ? "border-white/10 bg-[#121212] text-white placeholder:text-zinc-500 focus:border-white/25 focus:bg-[#161616]"
                  : "border-[#E5E5E9] bg-white text-[#111111] placeholder:text-[#66666F]/70 focus:border-[#111111]/30"
              }`}
            />
          </div>
        </div>

        {/* Password (hidden for Super Admin email verification flow) */}
        {!isSuperAdmin && (
          <div
            style={{ animationDelay: "350ms" }}
            className="animate-kairo-fade-in space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className={`block text-[12.5px] font-medium transition-colors duration-300 ${
                  isDark ? "text-zinc-200" : "text-[#111111]"
                }`}
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setIsForgotOpen(true)}
                className={`text-[12px] transition-colors duration-300 ${
                  isDark
                    ? "text-zinc-400 hover:text-zinc-200"
                    : "text-[#66666F] hover:text-[#111111]"
                }`}
              >
                Forgot password?
              </button>
            </div>
            <div className="relative flex items-center">
              <Lock className={`pointer-events-none absolute left-3.5 h-4 w-4 transition-colors duration-300 ${isDark ? "text-zinc-500" : "text-[#55555F]"}`} />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required={!isSuperAdmin}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`h-[53px] w-full rounded-xl border pl-10 pr-10 text-[13.5px] outline-none transition-colors duration-300 ${
                  isDark
                    ? "border-white/10 bg-[#121212] text-white placeholder:text-zinc-500 focus:border-white/25 focus:bg-[#161616]"
                    : "border-[#E5E5E9] bg-white text-[#111111] placeholder:text-[#66666F]/70 focus:border-[#111111]/30"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className={`absolute right-3 transition-colors duration-300 ${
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
        )}

        {/* Keep me signed in */}
        <div
          style={{ animationDelay: "430ms" }}
          className="animate-kairo-fade-in flex items-center pt-0.5"
        >
          <button
            type="button"
            role="checkbox"
            aria-checked={keepSignedIn}
            onClick={() => setKeepSignedIn((prev) => !prev)}
            className="group flex items-center gap-2.5 text-left"
          >
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors duration-300 ${
                keepSignedIn
                  ? isDark
                    ? "border-white bg-white text-black"
                    : "border-[#111111] bg-[#111111] text-white"
                  : isDark
                    ? "border-white/20 bg-[#121212] text-transparent group-hover:border-white/35"
                    : "border-[#E5E5E9] bg-white text-transparent group-hover:border-[#111111]/40"
              }`}
            >
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            <span className={`text-[12.5px] transition-colors duration-300 ${isDark ? "text-zinc-300" : "text-[#111111]"}`}>
              Keep me signed in for 30 days
            </span>
          </button>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isSubmitting}
          style={{ animationDelay: "520ms" }}
          className={`animate-kairo-fade-up group mt-3 flex h-[50px] w-full items-center justify-center gap-2 rounded-xl text-[14px] font-medium shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 ${
            isDark
              ? "bg-gradient-to-b from-white to-zinc-200 text-black hover:from-zinc-100 hover:to-zinc-300"
              : "bg-gradient-to-b from-[#242424] to-[#050505] text-white hover:from-[#2e2e2e] hover:to-[#111111]"
          }`}
        >
          <span>
            {isSubmitting
              ? isSuperAdmin
                ? "Sending code..."
                : "Signing in..."
              : isSuperAdmin
                ? "Continue with Email Verification"
                : "Sign in"}
          </span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      </form>

      {/* Create account link */}
      <p
        style={{ animationDelay: "610ms" }}
        className={`animate-kairo-fade-in mt-5 text-center text-[12.5px] transition-colors duration-300 ${
          isDark ? "text-zinc-400" : "text-[#66666F]"
        }`}
      >
        Don&apos;t have an account?{" "}
        <Link
          to="/register"
          className={`font-medium underline underline-offset-4 transition-colors duration-300 ${
            isDark
              ? "text-white hover:text-zinc-300"
              : "text-[#111111] hover:text-[#55555F]"
          }`}
        >
          Create one
        </Link>
      </p>

      {/* Security / workspace note */}
      <div
        style={{ animationDelay: "690ms" }}
        className={`animate-kairo-fade-in mt-3.5 flex items-center justify-center gap-1.5 text-[11.5px] transition-colors duration-300 ${
          isDark ? "text-zinc-500" : "text-[#66666F]"
        }`}
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>You&apos;ll choose a workspace after signing in.</span>
      </div>

      <ForgotPasswordModal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
        initialEmail={email}
      />
      <ResetPasswordModal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        token={resetToken}
      />
      <SuperAdminOtpModal
        isOpen={isSuperAdminOtpOpen}
        email={superAdminEmail}
        onVerified={(payload) => {
          dispatch(setCredentials(payload));
          setIsSuperAdminOtpOpen(false);
          navigate(payload?.redirectTo || "/admin/dashboard", { replace: true });
        }}
      />
    </div>
  );
}

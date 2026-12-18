import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Check,
  Building2,
} from "lucide-react";
import KairoLogo from "@/components/ui/Logo";
import VerifyEmailModal from "@/components/auth/VerifyEmailModal";
import { useTheme } from "../../context/Themecontext";
import {
  useRegisterMutation,
  useRegisterIndividualMutation,
} from "@/management/api/authApi";

function getPasswordStrength(password) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export default function RegisterForm() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const navigate = useNavigate();
  const [registrationType, setRegistrationType] = useState("organization");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);

  const [registerOrg, { isLoading: isOrgLoading }] = useRegisterMutation();
  const [registerInd, { isLoading: isIndLoading }] =
    useRegisterIndividualMutation();
  const isSubmitting = isOrgLoading || isIndLoading;

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleTypeChange = (type) => {
    if (type === registrationType) return;
    setRegistrationType(type);
    setOrganizationName("");
    setPassword("");
    setConfirmPassword("");
    setErrorMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (registrationType === "organization" && !organizationName.trim()) {
      setErrorMessage("Organization name is required.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }
    if (!agreedToTerms) {
      setErrorMessage("Please agree to the Terms of Service and Privacy Policy.");
      return;
    }

    try {
      if (registrationType === "individual") {
        await registerInd({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        }).unwrap();
      } else {
        await registerOrg({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          organizationName: organizationName.trim(),
        }).unwrap();
      }
      setIsVerifyOpen(true);
    } catch (err) {
      setErrorMessage(
        err?.data?.message ||
          (err?.status === "FETCH_ERROR"
            ? "Unable to connect to the server. Please check your connection or CORS settings."
            : "Registration failed. Please check your details.")
      );
    }
  };

  return (
    <div className="w-full max-w-[455px]">
      {/* Logo container */}
      <div
        className={`animate-kairo-fade-scale mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl border transition-all duration-300 hover:scale-105 ${
          isDark
            ? "border-white/10 bg-[#141414] shadow-[0_0_20px_rgba(255,255,255,0.03)]"
            : "border-[#E5E5E9] bg-white shadow-sm"
        }`}
      >
        <KairoLogo
          variant="icon"
          className={`h-6 w-6 rounded-md transition-all duration-300 ${isDark ? "" : "invert"}`}
        />
      </div>

      {/* Heading & subtitle */}
      <div className="text-center">
        <h2
          style={{ animationDelay: "80ms" }}
          className={`animate-kairo-fade-up text-[22px] font-semibold tracking-tight transition-colors duration-300 ${
            isDark ? "text-[#F5F5F5]" : "text-[#111111]"
          }`}
        >
          Create your account
        </h2>
        <p
          style={{ animationDelay: "160ms" }}
          className={`animate-kairo-fade-up mt-1 text-[13px] transition-colors duration-300 ${
            isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
          }`}
        >
          Free for 14 days. No card required.
        </p>
      </div>

      {/* Registration Type Selector */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {[
          {
            id: "individual",
            title: "Individual",
            description: "Personal workspace",
            Icon: User,
          },
          {
            id: "organization",
            title: "Organization",
            description: "Team & company CRM",
            Icon: Building2,
          },
        ].map(({ id, title, description, Icon }) => {
          const selected = registrationType === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleTypeChange(id)}
              aria-pressed={selected}
              className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all duration-200 ${
                selected
                  ? isDark
                    ? "border-white/40 bg-[#161618] text-[#F5F5F5]"
                    : "border-[#111111] bg-white text-[#111111] shadow-xs"
                  : isDark
                    ? "border-[#27272A] bg-[#111111] text-[#A1A1AA] hover:border-zinc-700"
                    : "border-[#E5E5E9] bg-[#FAFAFA] text-[#66666F] hover:border-zinc-300"
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  selected
                    ? isDark
                      ? "border-white/20 bg-white text-black"
                      : "border-[#111111] bg-[#111111] text-white"
                    : isDark
                      ? "border-[#27272A] bg-[#161616] text-[#A1A1AA]"
                      : "border-[#E5E5E9] bg-white text-[#55555F]"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[13px] font-semibold leading-tight">
                  {title}
                </p>
                <p
                  className={`mt-0.5 text-[11.5px] ${
                    isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
                  }`}
                >
                  {description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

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

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-3.5 space-y-2.5">
        {/* Full name */}
        <div
          style={{ animationDelay: "230ms" }}
          className="animate-kairo-fade-in space-y-1.5"
        >
          <label
            htmlFor="fullName"
            className={`block text-[12.5px] font-medium transition-colors duration-300 ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Full name
          </label>
          <div className="relative flex items-center">
            <User
              className={`pointer-events-none absolute left-3.5 h-4 w-4 transition-colors duration-300 ${
                isDark ? "text-zinc-500" : "text-[#55555F]"
              }`}
            />
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Morgan"
              className={`h-10 w-full rounded-xl border pl-10 pr-3.5 text-[13px] outline-none transition-colors duration-300 ${
                isDark
                  ? "border-[#27272A] bg-[#111111] text-[#F5F5F5] placeholder:text-zinc-500 focus:border-white/25 focus:bg-[#161616]"
                  : "border-[#E5E5E9] bg-white text-[#111111] placeholder:text-[#66666F]/70 focus:border-[#111111]/30"
              }`}
            />
          </div>
        </div>

        {/* Work email */}
        <div
          style={{ animationDelay: "310ms" }}
          className="animate-kairo-fade-in space-y-1.5"
        >
          <label
            htmlFor="register-email"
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
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className={`h-10 w-full rounded-xl border pl-10 pr-3.5 text-[13px] outline-none transition-colors duration-300 ${
                isDark
                  ? "border-[#27272A] bg-[#111111] text-[#F5F5F5] placeholder:text-zinc-500 focus:border-white/25 focus:bg-[#161616]"
                  : "border-[#E5E5E9] bg-white text-[#111111] placeholder:text-[#66666F]/70 focus:border-[#111111]/30"
              }`}
            />
          </div>
        </div>

        {/* Organization name (Organization registration only) */}
        {registrationType === "organization" && (
          <div className="animate-kairo-fade-in space-y-1.5">
            <label
              htmlFor="organizationName"
              className={`block text-[12.5px] font-medium transition-colors duration-300 ${
                isDark ? "text-[#F5F5F5]" : "text-[#111111]"
              }`}
            >
              Organization name
            </label>
            <div className="relative flex items-center">
              <Building2
                className={`pointer-events-none absolute left-3.5 h-4 w-4 transition-colors duration-300 ${
                  isDark ? "text-zinc-500" : "text-[#55555F]"
                }`}
              />
              <input
                id="organizationName"
                type="text"
                autoComplete="organization"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Acme Corp"
                className={`h-10 w-full rounded-xl border pl-10 pr-3.5 text-[13px] outline-none transition-colors duration-300 ${
                  isDark
                    ? "border-[#27272A] bg-[#111111] text-[#F5F5F5] placeholder:text-zinc-500 focus:border-white/25 focus:bg-[#161616]"
                    : "border-[#E5E5E9] bg-white text-[#111111] placeholder:text-[#66666F]/70 focus:border-[#111111]/30"
                }`}
              />
            </div>
          </div>
        )}

        {/* Password */}
        <div
          style={{ animationDelay: "390ms" }}
          className="animate-kairo-fade-in space-y-1.5"
        >
          <label
            htmlFor="register-password"
            className={`block text-[12.5px] font-medium transition-colors duration-300 ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Password
          </label>
          <div className="relative flex items-center">
            <Lock
              className={`pointer-events-none absolute left-3.5 h-4 w-4 transition-colors duration-300 ${
                isDark ? "text-zinc-500" : "text-[#55555F]"
              }`}
            />
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={`h-10 w-full rounded-xl border pl-10 pr-10 text-[13px] outline-none transition-colors duration-300 ${
                isDark
                  ? "border-[#27272A] bg-[#111111] text-[#F5F5F5] placeholder:text-zinc-500 focus:border-white/25 focus:bg-[#161616]"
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

          {/* Four subtle horizontal password strength indicators */}
          <div className="flex gap-1.5 pt-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((level) => {
              const active = strength >= level;
              return (
                <div
                  key={level}
                  className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                    active
                      ? isDark
                        ? "bg-white"
                        : "bg-[#111111]"
                      : isDark
                        ? "bg-[#27272A]"
                        : "bg-[#E5E5E9]"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Confirm password */}
        <div
          style={{ animationDelay: "470ms" }}
          className="animate-kairo-fade-in space-y-1.5"
        >
          <label
            htmlFor="confirmPassword"
            className={`block text-[12.5px] font-medium transition-colors duration-300 ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Confirm password
          </label>
          <div className="relative flex items-center">
            <Lock
              className={`pointer-events-none absolute left-3.5 h-4 w-4 transition-colors duration-300 ${
                isDark ? "text-zinc-500" : "text-[#55555F]"
              }`}
            />
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your password"
              className={`h-10 w-full rounded-xl border pl-10 pr-3.5 text-[13px] outline-none transition-colors duration-300 ${
                isDark
                  ? "border-[#27272A] bg-[#111111] text-[#F5F5F5] placeholder:text-zinc-500 focus:border-white/25 focus:bg-[#161616]"
                  : "border-[#E5E5E9] bg-white text-[#111111] placeholder:text-[#66666F]/70 focus:border-[#111111]/30"
              }`}
            />
          </div>
        </div>

        {/* Terms agreement checkbox */}
        <div
          style={{ animationDelay: "540ms" }}
          className="animate-kairo-fade-in flex items-center pt-1"
        >
          <button
            type="button"
            role="checkbox"
            aria-checked={agreedToTerms}
            onClick={() => setAgreedToTerms((prev) => !prev)}
            className="group flex items-center gap-2.5 text-left"
          >
            <span
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors duration-300 ${
                agreedToTerms
                  ? isDark
                    ? "border-white bg-white text-black"
                    : "border-[#111111] bg-[#111111] text-white"
                  : isDark
                    ? "border-white/20 bg-[#111111] text-transparent group-hover:border-white/35"
                    : "border-[#E5E5E9] bg-white text-transparent group-hover:border-[#111111]/40"
              }`}
            >
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            <span
              className={`text-[12.5px] transition-colors duration-300 ${
                isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
              }`}
            >
              I agree to the{" "}
              <Link
                to="/terms"
                onClick={(e) => e.stopPropagation()}
                className={`underline underline-offset-4 transition-colors duration-300 ${
                  isDark
                    ? "text-[#F5F5F5] hover:text-zinc-300"
                    : "text-[#111111] hover:text-[#55555F]"
                }`}
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                to="/privacy"
                onClick={(e) => e.stopPropagation()}
                className={`underline underline-offset-4 transition-colors duration-300 ${
                  isDark
                    ? "text-[#F5F5F5] hover:text-zinc-300"
                    : "text-[#111111] hover:text-[#55555F]"
                }`}
              >
                Privacy Policy
              </Link>
              .
            </span>
          </button>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isSubmitting || !agreedToTerms}
          style={{ animationDelay: "620ms" }}
          className={`animate-kairo-fade-up group mt-1.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[13.5px] font-medium shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 ${
            isDark
              ? "bg-gradient-to-b from-white to-zinc-200 text-black hover:from-zinc-100 hover:to-zinc-300"
              : "bg-gradient-to-b from-[#242424] to-[#050505] text-white hover:from-[#2e2e2e] hover:to-[#111111]"
          }`}
        >
          <span>{isSubmitting ? "Creating account..." : "Create account"}</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      </form>

      {/* Footer */}
      <p
        style={{ animationDelay: "700ms" }}
        className={`animate-kairo-fade-in mt-3.5 text-center text-[12.5px] transition-colors duration-300 ${
          isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
        }`}
      >
        Already have an account?{" "}
        <Link
          to="/login"
          className={`font-medium underline underline-offset-4 transition-colors duration-300 ${
            isDark
              ? "text-[#F5F5F5] hover:text-zinc-300"
              : "text-[#111111] hover:text-[#55555F]"
          }`}
        >
          Sign in
        </Link>
      </p>

      <VerifyEmailModal
        isOpen={isVerifyOpen}
        onClose={() => setIsVerifyOpen(false)}
        email={email.trim()}
        onVerified={() => {
          setIsVerifyOpen(false);
          navigate("/login");
        }}
      />
    </div>
  );
}


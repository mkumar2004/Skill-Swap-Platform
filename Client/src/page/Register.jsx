import React from "react";
import ThemeToggle from "../components/ThemeToggle";
import KairoLogo from "@/components/ui/Logo";
import CrmOrbitVisual from "@/components/auth/CrmOrbitVisual";
import RegisterForm from "@/components/auth/RegisterForm";
import { useTheme } from "../context/Themecontext";

const REGISTRATION_STEPS = [
  {
    step: 1,
    title: "Create your account",
    description: "One login that follows you across every workspace.",
    active: true,
  },
  {
    step: 2,
    title: "Verify your email",
    description: "A six-digit code confirms it's really you.",
    active: false,
  },
  {
    step: 3,
    title: "Create or join a workspace",
    description: "Start your own, or accept an invitation from your team.",
    active: false,
  },
];

export default function Register() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <main
      className={`grid min-h-screen w-full overflow-x-hidden transition-colors duration-300 lg:grid-cols-[44%_56%] ${
        isDark ? "bg-[#090909] text-[#F5F5F5]" : "bg-[#FAFAFA] text-[#111111]"
      }`}
    >
      {/* Left brand & steps section */}
      <section
        className={`relative hidden min-h-screen flex-col justify-between overflow-hidden border-r p-[62px] transition-colors duration-300 lg:flex ${
          isDark
            ? "border-[#27272A] bg-[#0A0A0A]"
            : "border-[#E5E5E9] bg-[#F3F3F4]"
        }`}
      >
        {/* Top brand header */}
        <div className="animate-kairo-fade-scale mt-1 ml-1 flex items-center gap-3 transition-transform duration-200 hover:scale-[1.02]">
          <KairoLogo
            variant="icon"
            className={`h-7 w-7 rounded-lg transition-all duration-300 ${isDark ? "" : "invert"}`}
          />
          <span
            className={`text-[15px] font-semibold tracking-tight transition-colors duration-300 ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Kairo
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wider transition-colors duration-300 ${
              isDark
                ? "border-white/10 bg-white/[0.03] text-[#A1A1AA]"
                : "border-[#E5E5E9] bg-white/70 text-[#66666F]"
            }`}
          >
            CRM
          </span>
        </div>

        {/* Center orbital CRM visualization */}
        <div className="my-auto flex items-center justify-center">
          <CrmOrbitVisual />
        </div>

        {/* Bottom HOW IT WORKS steps */}
        <div className="animate-kairo-fade-up max-w-md pt-2">
          <p
            className={`mb-4 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors duration-300 ${
              isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
            }`}
          >
            HOW IT WORKS
          </p>

          <div className="relative space-y-5">
            {REGISTRATION_STEPS.map(({ step, title, description, active }, index) => (
              <div key={step} className="relative flex items-start gap-3.5">
                {/* Vertical connecting line */}
                {index < REGISTRATION_STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[13px] top-7 h-[calc(100%+4px)] w-px transition-colors duration-300 ${
                      isDark ? "bg-[#27272A]" : "bg-[#E5E5E9]"
                    }`}
                  />
                )}

                {/* Numbered circle */}
                <div
                  className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11.5px] font-semibold transition-colors duration-300 ${
                    active
                      ? isDark
                        ? "border-white bg-white text-black"
                        : "border-[#111111] bg-[#111111] text-white"
                      : isDark
                        ? "border-[#27272A] bg-[#0A0A0A] text-[#A1A1AA]"
                        : "border-[#E5E5E9] bg-white text-[#66666F]"
                  }`}
                >
                  {step}
                </div>

                {/* Step text */}
                <div className="pt-0.5">
                  <h3
                    className={`text-[13.5px] font-semibold leading-snug transition-colors duration-300 ${
                      isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                    }`}
                  >
                    {title}
                  </h3>
                  <p
                    className={`mt-0.5 text-[12.5px] leading-relaxed transition-colors duration-300 ${
                      isDark ? "text-[#A1A1AA]" : "text-[#66666F]"
                    }`}
                  >
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Right registration form section */}
      <section
        className={`relative flex min-h-screen items-center justify-center px-5 py-4 transition-colors duration-300 lg:h-screen lg:overflow-hidden lg:py-6 ${
          isDark ? "bg-[#090909]" : "bg-[#FAFAFA]"
        }`}
      >
        <div className="absolute right-6 top-6">
          <ThemeToggle />
        </div>

        <RegisterForm />
      </section>
    </main>
  );
}

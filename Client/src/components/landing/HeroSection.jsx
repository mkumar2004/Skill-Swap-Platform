import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import HeroDashboardPreview from "@/components/landing/HeroDashboardPreview";
import AnimatedGlobe from "@/components/landing/AnimatedGlobe";
import AmbientBackground from "@/components/landing/AmbientBackground";
import FloatingCrmIcons from "@/components/landing/FloatingCrmIcons";

export default function HeroSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section className="relative overflow-hidden px-5 pt-12 pb-14 sm:px-8 sm:pt-16 sm:pb-20">
      {/* Layer 2: Ambient gradient lighting */}
      <AmbientBackground />

      {/* Layer 3: Rotating 3D Digital Globe */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-6 z-0 h-[440px] w-[440px] -translate-x-1/2 opacity-80 sm:h-[580px] sm:w-[580px]"
      >
        <AnimatedGlobe className="h-full w-full" />
      </div>

      {/* Layer 4: Floating CRM icons */}
      <FloatingCrmIcons />

      {/* Layer 5: Hero Content */}
      <div className="relative z-10 mx-auto max-w-4xl text-center">
        {/* Eyebrow badge */}
        <div
          className={`animate-kairo-fade-scale inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-medium tracking-[0.08em] uppercase transition-colors ${
            isDark
              ? "border-[#27272A] bg-[#111111] text-[#A1A1AA]"
              : "border-[#E5E5E5] bg-[#F8F8F8] text-[#52525B]"
          }`}
        >
          <Sparkles className="h-3 w-3" />
          <span>An intelligent workspace for modern teams</span>
        </div>

        {/* Main headline */}
        <h1
          style={{ animationDelay: "90ms" }}
          className={`animate-kairo-fade-up mt-5 text-[34px] font-semibold leading-[1.06] tracking-[-0.03em] sm:text-[52px] ${
            isDark ? "text-[#F5F5F5]" : "text-[#111111]"
          }`}
        >
          Every Relationship.
          <br />
          Every Opportunity.{" "}
          <span className="text-[#71717A]">
            One Intelligent Workspace.
          </span>
        </h1>

        {/* Supporting text */}
        <p
          style={{ animationDelay: "180ms" }}
          className={`animate-kairo-fade-up mx-auto mt-6 max-w-2xl text-[15px] leading-relaxed sm:text-[17px] ${
            isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
          }`}
        >
          Manage your customers, streamline sales, empower your team, and make
          smarter business decisions with Kairo — your intelligent CRM
          workspace.
        </p>

        {/* CTAs */}
        <div
          style={{ animationDelay: "260ms" }}
          className="animate-kairo-fade-up mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Link
            to="/register"
            className={`group inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-6 text-[14px] font-medium transition-all duration-200 hover:-translate-y-0.5 sm:w-auto ${
              isDark
                ? "bg-[#F5F5F5] text-[#080808] hover:bg-white"
                : "bg-[#111111] text-white hover:bg-[#242424]"
            }`}
          >
            <span>Get Started</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <a
            href="#features"
            className={`inline-flex h-11 w-full items-center justify-center rounded-xl border px-6 text-[14px] font-medium transition-colors duration-200 sm:w-auto ${
              isDark
                ? "border-[#27272A] bg-[#111111] text-[#F5F5F5] hover:bg-[#161616]"
                : "border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#F8F8F8]"
            }`}
          >
            Explore Features
          </a>
        </div>

        {/* Supporting note */}
        <p className="mt-4 text-[12px] text-[#71717A]">
          One workspace. Better business visibility.
        </p>
      </div>

      {/* Dashboard Preview */}
      <div className="relative z-10">
        <HeroDashboardPreview />
      </div>
    </section>
  );
}


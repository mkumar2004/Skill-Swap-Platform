import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import AnimatedSection from "@/components/landing/AnimatedSection";

export default function FinalCTA() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section className="px-5 py-14 sm:px-8 sm:py-20">
      <AnimatedSection className="mx-auto max-w-[1200px]">
        <div
          className={`relative overflow-hidden rounded-3xl border px-6 py-16 text-center transition-colors duration-300 sm:px-12 sm:py-20 ${
            isDark
              ? "border-[#27272A] bg-[#111111]"
              : "border-[#E5E5E5] bg-[#F8F8F8]"
          }`}
        >
          <div
            aria-hidden="true"
            className="animate-kairo-ambient-drift pointer-events-none absolute left-1/2 top-1/2 h-[300px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
            style={{
              background: isDark
                ? "radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)"
                : "radial-gradient(circle, rgba(17,17,17,0.035) 0%, transparent 70%)",
            }}
          />
          <h2
            className={`text-[30px] font-semibold leading-[1.12] tracking-tight sm:text-[44px] ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Bring your entire
            <br />
            business into focus.
          </h2>
          <p
            className={`mx-auto mt-4 max-w-xl text-[15px] leading-relaxed ${
              isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
            }`}
          >
            Build stronger customer relationships and manage your business with
            greater clarity.
          </p>
          <div className="mt-8">
            <Link
              to="/register"
              className={`group inline-flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-[14px] font-medium transition-all duration-200 hover:-translate-y-0.5 ${
                isDark
                  ? "bg-[#F5F5F5] text-[#080808] hover:bg-white"
                  : "bg-[#111111] text-white hover:bg-[#242424]"
              }`}
            >
              <span>Get Started with Kairo</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </AnimatedSection>
    </section>
  );
}


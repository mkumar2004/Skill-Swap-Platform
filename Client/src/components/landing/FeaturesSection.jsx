import React from "react";
import {
  Users,
  Target,
  Kanban,
  MessageSquare,
  Sparkles,
  BarChart3,
} from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import { FEATURES } from "@/data/landingData";
import AnimatedSection from "@/components/landing/AnimatedSection";

const ICON_MAP = {
  Users,
  Target,
  Kanban,
  MessageSquare,
  Sparkles,
  BarChart3,
};

export default function FeaturesSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section id="features" className="relative overflow-hidden px-5 py-16 sm:px-8 sm:py-20">
      <div
        aria-hidden="true"
        className="animate-kairo-ambient-drift pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background: isDark
            ? "radial-gradient(circle, rgba(255,255,255,0.03) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(17,17,17,0.025) 0%, transparent 70%)",
        }}
      />
      <div className="relative z-10 mx-auto max-w-[1200px]">
        <AnimatedSection className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#71717A]">
            Capabilities
          </p>
          <h2
            className={`mt-3 text-[30px] font-semibold tracking-tight sm:text-[40px] ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Everything your team needs to grow.
          </h2>
          <p
            className={`mt-3 text-[15px] leading-relaxed ${
              isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
            }`}
          >
            An interconnected CRM workspace, built around how modern businesses
            actually work.
          </p>
        </AnimatedSection>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, description, icon }, index) => {
            const Icon = ICON_MAP[icon] || Sparkles;
            return (
              <AnimatedSection key={title} delay={index * 60}>
                <div
                  className={`group h-full rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-0.5 ${
                    isDark
                      ? "border-[#27272A] bg-[#111111] hover:border-zinc-700 hover:bg-[#161616]"
                      : "border-[#E5E5E5] bg-white hover:border-zinc-300 hover:shadow-sm"
                  }`}
                >
                  <div
                    className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 ${
                      isDark
                        ? "border-[#27272A] bg-[#161616] text-[#F5F5F5]"
                        : "border-[#E5E5E5] bg-[#F8F8F8] text-[#111111]"
                    }`}
                  >
                    <Icon className="h-4 w-4 stroke-[1.75]" />
                  </div>
                  <h3
                    className={`text-[16px] font-semibold tracking-tight ${
                      isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                    }`}
                  >
                    {title}
                  </h3>
                  <p
                    className={`mt-2 text-[13.5px] leading-relaxed ${
                      isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
                    }`}
                  >
                    {description}
                  </p>
                </div>
              </AnimatedSection>
            );
          })}
        </div>
      </div>
    </section>
  );
}


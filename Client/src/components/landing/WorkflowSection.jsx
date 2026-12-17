import React from "react";
import { Inbox, FolderKanban, Users, TrendingUp } from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import { WORKFLOW_STEPS } from "@/data/landingData";
import AnimatedSection from "@/components/landing/AnimatedSection";

const ICON_MAP = { Inbox, FolderKanban, Users, TrendingUp };

export default function WorkflowSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section
      className={`border-y px-5 py-16 transition-colors duration-300 sm:px-8 sm:py-20 ${
        isDark
          ? "border-[#27272A] bg-[#0D0D0D]"
          : "border-[#E5E5E5] bg-[#F8F8F8]"
      }`}
    >
      <div className="mx-auto max-w-[1200px]">
        <AnimatedSection className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#71717A]">
            How It Works
          </p>
          <h2
            className={`mt-3 text-[30px] font-semibold leading-[1.12] tracking-tight sm:text-[40px] ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            From first interaction
            <br />
            to lasting relationships.
          </h2>
        </AnimatedSection>

        <div className="relative mt-14 grid gap-8 md:grid-cols-4 md:gap-6">
          {/* Connecting line on desktop with animated light beam */}
          <div
            aria-hidden="true"
            className={`absolute left-0 right-0 top-5 hidden h-px overflow-hidden md:block ${
              isDark ? "bg-[#27272A]" : "bg-[#E5E5E5]"
            }`}
          >
            <div
              className={`animate-kairo-workflow-beam h-full w-24 ${
                isDark
                  ? "bg-gradient-to-r from-transparent via-white/70 to-transparent"
                  : "bg-gradient-to-r from-transparent via-black/50 to-transparent"
              }`}
            />
          </div>

          {WORKFLOW_STEPS.map(({ number, title, description, icon }, index) => {
            const Icon = ICON_MAP[icon] || Inbox;
            return (
              <AnimatedSection key={number} delay={index * 90}>
                <div className="relative flex flex-col">
                  <div className="flex items-center gap-3">
                    <div
                      className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border text-[12px] font-semibold transition-colors ${
                        index === 0
                          ? isDark
                            ? "border-[#F5F5F5] bg-[#F5F5F5] text-[#080808]"
                            : "border-[#111111] bg-[#111111] text-white"
                          : isDark
                            ? "border-[#27272A] bg-[#111111] text-[#A1A1AA]"
                            : "border-[#E5E5E5] bg-white text-[#52525B]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-[11px] font-semibold tracking-wider text-[#71717A]">
                      STEP {number}
                    </span>
                  </div>

                  <h3
                    className={`mt-5 text-[16px] font-semibold ${
                      isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                    }`}
                  >
                    {title}
                  </h3>
                  <p
                    className={`mt-1.5 text-[13.5px] leading-relaxed ${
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


import React from "react";
import {
  Sparkles,
  FileText,
  CheckSquare,
  TrendingUp,
  Workflow,
  Check,
} from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import { AI_CAPABILITIES } from "@/data/landingData";
import AnimatedSection from "@/components/landing/AnimatedSection";

const ICON_MAP = { Sparkles, FileText, CheckSquare, TrendingUp, Workflow };

export default function AISection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section id="ai" className="px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-[1200px]">
        <AnimatedSection className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#71717A]">
            AI Intelligence
          </p>
          <h2
            className={`mt-3 text-[30px] font-semibold leading-[1.12] tracking-tight sm:text-[40px] ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Make smarter
            <br />
            decisions with AI.
          </h2>
          <p
            className={`mt-3 text-[15px] leading-relaxed ${
              isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
            }`}
          >
            Turn customer information and business activity into actionable
            intelligence.
          </p>
        </AnimatedSection>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-2">
          {/* Left: Capabilities list */}
          <div className="space-y-3">
            {AI_CAPABILITIES.map(({ title, description, icon }, index) => {
              const Icon = ICON_MAP[icon] || Sparkles;
              return (
                <AnimatedSection key={title} delay={index * 60}>
                  <div
                    className={`flex items-start gap-4 rounded-xl border p-4 transition-all duration-200 ${
                      isDark
                        ? "border-[#27272A] bg-[#111111] hover:border-zinc-700 hover:bg-[#161616]"
                        : "border-[#E5E5E5] bg-white hover:border-zinc-300 hover:shadow-xs"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                        isDark
                          ? "border-[#27272A] bg-[#161616] text-[#F5F5F5]"
                          : "border-[#E5E5E5] bg-[#F8F8F8] text-[#111111]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3
                        className={`text-[14px] font-semibold ${
                          isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                        }`}
                      >
                        {title}
                      </h3>
                      <p
                        className={`mt-0.5 text-[13px] ${
                          isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
                        }`}
                      >
                        {description}
                      </p>
                    </div>
                  </div>
                </AnimatedSection>
              );
            })}
          </div>

          {/* Right: AI Assistant Interface Preview */}
          <AnimatedSection delay={150}>
            <div
              className={`rounded-2xl border p-6 shadow-xl transition-colors duration-300 ${
                isDark
                  ? "border-[#27272A] bg-[#111111]"
                  : "border-[#E5E5E5] bg-white"
              }`}
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[12px] font-medium text-[#71717A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Kairo AI Insights</span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    isDark
                      ? "bg-[#F5F5F5] text-[#080808]"
                      : "bg-[#111111] text-white"
                  }`}
                >
                  High priority
                </span>
              </div>

              {/* Sample customer profile */}
              <div
                className={`rounded-xl border p-4 ${
                  isDark
                    ? "border-[#27272A] bg-[#0D0D0D]"
                    : "border-[#E5E5E5] bg-[#F8F8F8]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p
                      className={`text-[14px] font-semibold ${
                        isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                      }`}
                    >
                      Priya Nair
                    </p>
                    <p className="text-[12px] text-[#71717A]">
                      Vanguard Corp · Negotiation
                    </p>
                  </div>
                  <span
                    className={`text-[13px] font-semibold ${
                      isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                    }`}
                  >
                    88 / 100
                  </span>
                </div>
                <div
                  className={`mt-3 h-1.5 w-full overflow-hidden rounded-full ${
                    isDark ? "bg-[#27272A]" : "bg-[#E5E5E5]"
                  }`}
                >
                  <div
                    className={`h-full rounded-full ${
                      isDark ? "bg-[#F5F5F5]" : "bg-[#111111]"
                    }`}
                    style={{ width: "88%" }}
                  />
                </div>
              </div>

              {/* Customer summary */}
              <div className="mt-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                  Interaction summary
                </p>
                <p
                  className={`mt-1.5 text-[13px] leading-relaxed ${
                    isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
                  }`}
                >
                  Opened the proposal twice in 24 hours. Pricing section was
                  reviewed for 4m 12s; decision-maker requested security docs.
                </p>
              </div>

              {/* Suggested next actions */}
              <div className="mt-5">
                <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                  Suggested next actions
                </p>
                <div className="space-y-2">
                  {[
                    "Send revised proposal by Friday",
                    "Schedule a follow-up call next week",
                  ].map((action) => (
                    <div
                      key={action}
                      className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-[12.5px] ${
                        isDark
                          ? "border-[#27272A] bg-[#0D0D0D] text-[#F5F5F5]"
                          : "border-[#E5E5E5] bg-[#FAFAFA] text-[#111111]"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                      <span>{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </div>
    </section>
  );
}


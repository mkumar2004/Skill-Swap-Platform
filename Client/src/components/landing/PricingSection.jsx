import React from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import { PRICING_PLANS } from "@/data/landingData";
import AnimatedSection from "@/components/landing/AnimatedSection";

export default function PricingSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section id="pricing" className="px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-[1200px]">
        <AnimatedSection className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#71717A]">
            Pricing
          </p>
          <h2
            className={`mt-3 text-[30px] font-semibold leading-[1.12] tracking-tight sm:text-[40px] ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Simple plans that
            <br />
            scale with your team.
          </h2>
          <p
            className={`mt-3 text-[15px] leading-relaxed ${
              isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
            }`}
          >
            Choose a plan that fits your team&apos;s needs as your business grows.
          </p>
        </AnimatedSection>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {PRICING_PLANS.map((plan, index) => (
            <AnimatedSection key={plan.name} delay={index * 80}>
              <div
                className={`flex h-full flex-col justify-between rounded-2xl border p-7 transition-all duration-300 hover:-translate-y-0.5 ${
                  plan.recommended
                    ? isDark
                      ? "border-zinc-500 bg-[#161616] shadow-xl"
                      : "border-[#111111] bg-white shadow-lg"
                    : isDark
                      ? "border-[#27272A] bg-[#111111] hover:border-zinc-700"
                      : "border-[#E5E5E5] bg-white hover:border-zinc-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`text-[18px] font-semibold ${
                        isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                      }`}
                    >
                      {plan.name}
                    </h3>
                    {plan.recommended && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          isDark
                            ? "bg-[#F5F5F5] text-[#080808]"
                            : "bg-[#111111] text-white"
                        }`}
                      >
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[13px] text-[#71717A]">
                    {plan.subtitle}
                  </p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span
                      className={`text-[36px] font-semibold tracking-tight ${
                        isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                      }`}
                    >
                      {plan.price}
                    </span>
                    {plan.period && (
                      <span className="text-[13px] text-[#71717A]">
                        {plan.period}
                      </span>
                    )}
                  </div>

                  <ul className="mt-6 space-y-3">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className={`flex items-center gap-2.5 text-[13px] ${
                          isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
                        }`}
                      >
                        <Check className="h-4 w-4 shrink-0 text-[#71717A]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/register"
                  className={`mt-8 flex h-10 w-full items-center justify-center rounded-xl text-[13.5px] font-medium transition-all duration-200 ${
                    plan.recommended
                      ? isDark
                        ? "bg-[#F5F5F5] text-[#080808] hover:bg-white"
                        : "bg-[#111111] text-white hover:bg-[#242424]"
                      : isDark
                        ? "border border-[#27272A] bg-[#0D0D0D] text-[#F5F5F5] hover:bg-[#161616]"
                        : "border border-[#E5E5E5] bg-[#F8F8F8] text-[#111111] hover:bg-[#E5E5E5]/60"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            </AnimatedSection>
          ))}
        </div>
      </div>
    </section>
  );
}


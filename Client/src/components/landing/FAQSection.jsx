import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import { FAQ_ITEMS } from "@/data/landingData";
import AnimatedSection from "@/components/landing/AnimatedSection";

export default function FAQSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      className={`border-t px-5 py-16 transition-colors duration-300 sm:px-8 sm:py-20 ${
        isDark
          ? "border-[#27272A] bg-[#080808]"
          : "border-[#E5E5E5] bg-white"
      }`}
    >
      <div className="mx-auto max-w-3xl">
        <AnimatedSection className="text-center">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#71717A]">
            FAQ
          </p>
          <h2
            className={`mt-3 text-[30px] font-semibold tracking-tight sm:text-[40px] ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Questions, answered.
          </h2>
        </AnimatedSection>

        <div className="mt-12 divide-y divide-[#27272A]/20">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={item.question}
                className={`border-b py-4 ${
                  isDark ? "border-[#27272A]" : "border-[#E5E5E5]"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
                  className="flex w-full items-center justify-between gap-4 py-2 text-left"
                >
                  <span
                    className={`text-[15px] font-medium ${
                      isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                    }`}
                  >
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#71717A] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p
                    className={`animate-kairo-fade-in pt-2 pb-1 text-[13.5px] leading-relaxed ${
                      isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
                    }`}
                  >
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}


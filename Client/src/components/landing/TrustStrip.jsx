import React from "react";
import { Users, Layers, Sparkles, Activity } from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import { TRUST_ITEMS } from "@/data/landingData";
import AnimatedSection from "@/components/landing/AnimatedSection";

const ICON_MAP = { Users, Layers, Sparkles, Activity };

export default function TrustStrip() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section
      className={`border-y py-8 transition-colors duration-300 ${
        isDark
          ? "border-[#27272A] bg-[#0D0D0D]"
          : "border-[#E5E5E5] bg-[#F8F8F8]"
      }`}
    >
      <AnimatedSection className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#27272A]/40">
          {TRUST_ITEMS.map(({ label, icon }) => {
            const Icon = ICON_MAP[icon] || Sparkles;
            return (
              <div
                key={label}
                className="flex items-center justify-center gap-3 px-4 text-center lg:justify-center"
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
                  }`}
                />
                <span
                  className={`text-[13px] font-medium ${
                    isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </AnimatedSection>
    </section>
  );
}


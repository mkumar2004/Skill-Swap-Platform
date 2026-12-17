import React from "react";
import { useTheme } from "@/context/Themecontext";

export default function AmbientBackground() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Top-left ambient orb */}
      <div
        className="animate-kairo-ambient-drift absolute -left-32 -top-24 h-[420px] w-[420px] rounded-full blur-3xl"
        style={{
          background: isDark
            ? "radial-gradient(circle, rgba(255,255,255,0.045) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(17,17,17,0.035) 0%, transparent 70%)",
        }}
      />

      {/* Center-right ambient orb */}
      <div
        className="animate-kairo-ambient-drift absolute -right-24 top-16 h-[480px] w-[480px] rounded-full blur-3xl"
        style={{
          animationDelay: "-6s",
          background: isDark
            ? "radial-gradient(circle, rgba(161,161,170,0.05) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(82,82,91,0.04) 0%, transparent 70%)",
        }}
      />
    </div>
  );
}


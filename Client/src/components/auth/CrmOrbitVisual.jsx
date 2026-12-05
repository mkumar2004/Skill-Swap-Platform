import React from "react";
import {
  TrendingUp,
  Building2,
  Phone,
  Calendar,
  Briefcase,
  Mail,
  MessageSquare,
  User,
} from "lucide-react";
import { useTheme } from "../../context/Themecontext";

const ORBIT_NODES = [
  { angle: -90, Icon: TrendingUp, label: "Analytics" },
  { angle: -45, Icon: Building2, label: "Companies" },
  { angle: 0, Icon: Phone, label: "Calls" },
  { angle: 45, Icon: Calendar, label: "Calendar" },
  { angle: 90, Icon: Briefcase, label: "Deals" },
  { angle: 135, Icon: Mail, label: "Email" },
  { angle: 180, Icon: MessageSquare, label: "Messages" },
  { angle: 225, Icon: User, label: "Contacts" },
];

export default function CrmOrbitVisual() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const width = 540;
  const height = 350;
  const cx = width / 2;
  const cy = height / 2;
  const rxOuter = 220;
  const ryOuter = 132;
  const rxInner = 102;
  const ryInner = 62;

  return (
    <div className="relative flex w-full items-center justify-center py-2 select-none">
      {/* Subtle radial glow behind the visualization */}
      <div
        className="animate-kairo-glow-breathe pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: isDark
            ? "radial-gradient(circle at center, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.015) 42%, transparent 72%)"
            : "radial-gradient(circle at center, rgba(0,0,0,0.035) 0%, rgba(0,0,0,0.01) 42%, transparent 72%)",
        }}
      />

      <div className="relative w-full max-w-[540px]" style={{ aspectRatio: `${width} / ${height}` }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Outer dotted orbit */}
          <ellipse
            cx={cx}
            cy={cy}
            rx={rxOuter}
            ry={ryOuter}
            fill="none"
            stroke={isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.12)"}
            strokeWidth="1"
            strokeDasharray="2 5"
            className="animate-kairo-orbit-slow transition-colors duration-300"
          />

          {/* Inner subtle ellipse */}
          <ellipse
            cx={cx}
            cy={cy}
            rx={rxInner}
            ry={ryInner}
            fill="none"
            stroke={isDark ? "rgba(255, 255, 255, 0.11)" : "rgba(0, 0, 0, 0.10)"}
            strokeWidth="1"
            className="transition-colors duration-300"
          />

          {/* Dashed orbital connection lines from center to each node */}
          {ORBIT_NODES.map(({ angle, label }) => {
            const rad = (angle * Math.PI) / 180;
            const x = cx + rxOuter * Math.cos(rad);
            const y = cy + ryOuter * Math.sin(rad);
            return (
              <line
                key={label}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke={isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.09)"}
                strokeWidth="1"
                strokeDasharray="2 4"
                className="animate-kairo-orbit-dash transition-colors duration-300"
              />
            );
          })}
        </svg>

        {/* Central circular Kairo logo */}
        <div
          className={`animate-kairo-center-pulse absolute left-1/2 top-1/2 flex h-20 w-20 items-center justify-center rounded-full border transition-colors duration-300 ${
            isDark
              ? "border-white/15 bg-white/[0.03]"
              : "border-black/10 bg-black/[0.03]"
          }`}
        >
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-full transition-colors duration-300 ${
              isDark
                ? "bg-white text-black shadow-[0_0_28px_rgba(255,255,255,0.18)]"
                : "bg-[#111111] text-white shadow-[0_0_24px_rgba(0,0,0,0.12)]"
            }`}
          >
            <span className="text-2xl font-semibold tracking-tight">K</span>
          </div>
        </div>

        {/* 8 surrounding circular icon nodes orbiting along the outer ellipse */}
        <div
          className="animate-kairo-orbit-spin pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            width: `${((rxOuter * 2) / width) * 100}%`,
            aspectRatio: "1 / 1",
          }}
        >
          {ORBIT_NODES.map(({ angle, Icon, label }) => {
            const rad = (angle * Math.PI) / 180;
            const xPct = 50 + 50 * Math.cos(rad);
            const yPct = 50 + 50 * Math.sin(rad);

            return (
              <div
                key={label}
                style={{ left: `${xPct}%`, top: `${yPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
              >
                <div
                  title={label}
                  className={`animate-kairo-orbit-counter-spin pointer-events-auto group flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300 ${
                    isDark
                      ? "border-white/10 bg-[#111111] text-zinc-400 shadow-[0_0_16px_rgba(255,255,255,0.06)] hover:border-white/25 hover:text-zinc-200 hover:shadow-[0_0_20px_rgba(255,255,255,0.12)]"
                      : "border-[#E5E5E9] bg-white text-[#55555F] shadow-sm hover:border-black/20 hover:text-[#111111]"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] stroke-[1.6] transition-transform duration-200 group-hover:scale-110" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}


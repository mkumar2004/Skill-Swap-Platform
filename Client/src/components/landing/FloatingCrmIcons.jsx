import React from "react";
import {
  Users,
  Network,
  BarChart3,
  Target,
  Sparkles,
  Briefcase,
  MessageCircle,
} from "lucide-react";
import { useTheme } from "@/context/Themecontext";

const FLOATING_ICONS = [
  { Icon: Users, top: "14%", left: "7%", delay: "0s", duration: "8s" },
  { Icon: Network, top: "24%", right: "8%", delay: "1.4s", duration: "9.5s" },
  { Icon: BarChart3, top: "46%", left: "5%", delay: "2.2s", duration: "10s" },
  { Icon: Target, top: "52%", right: "6%", delay: "0.8s", duration: "8.5s" },
  { Icon: Sparkles, top: "10%", right: "18%", delay: "3.1s", duration: "9s" },
  { Icon: Briefcase, top: "34%", left: "12%", delay: "1.8s", duration: "11s" },
  { Icon: MessageCircle, top: "36%", right: "14%", delay: "2.7s", duration: "9.2s" },
];

export default function FloatingCrmIcons() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block"
    >
      {FLOATING_ICONS.map(({ Icon, top, left, right, delay, duration }, idx) => (
        <div
          key={idx}
          style={{
            top,
            left,
            right,
            animationDelay: delay,
            animationDuration: duration,
          }}
          className={`animate-kairo-float-icon absolute flex h-10 w-10 items-center justify-center rounded-xl border backdrop-blur-xs ${
            isDark
              ? "border-white/[0.06] bg-white/[0.02] text-zinc-400"
              : "border-black/[0.06] bg-black/[0.02] text-zinc-500"
          }`}
        >
          <Icon className="h-4 w-4 stroke-[1.5]" />
        </div>
      ))}
    </div>
  );
}


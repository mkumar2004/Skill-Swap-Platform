import React from "react";
import { Link } from "react-router-dom";
import KairoLogo from "@/components/ui/Logo";
import { useTheme } from "@/context/Themecontext";

const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Solutions", href: "#ai" },
      { label: "Pricing", href: "#pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#product" },
      { label: "Contact", href: "#faq" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "#faq" },
      { label: "Help Center", href: "#faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "#faq" },
      { label: "Terms of Service", href: "#faq" },
    ],
  },
];

export default function Footer() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <footer
      className={`border-t px-5 py-14 transition-colors duration-300 sm:px-8 ${
        isDark
          ? "border-[#27272A] bg-[#080808]"
          : "border-[#E5E5E5] bg-white"
      }`}
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="grid gap-10 md:grid-cols-[1.5fr_repeat(4,1fr)]">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5">
              <KairoLogo
                variant="icon"
                className={`h-7 w-7 rounded-lg ${isDark ? "" : "invert"}`}
              />
              <span
                className={`text-[15px] font-semibold tracking-tight ${
                  isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                }`}
              >
                Kairo
              </span>
            </div>
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-[#71717A]">
              An intelligent CRM workspace for managing contacts, leads, sales
              pipelines and team activity in one place.
            </p>
          </div>

          {/* Columns */}
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h4
                className={`text-[12px] font-semibold uppercase tracking-wider ${
                  isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                }`}
              >
                {col.title}
              </h4>
              <ul className="mt-3 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className={`text-[13px] transition-colors ${
                        isDark
                          ? "text-[#A1A1AA] hover:text-[#F5F5F5]"
                          : "text-[#52525B] hover:text-[#111111]"
                      }`}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 pt-2 text-[12px] text-[#71717A] sm:flex-row">
          <p>© {new Date().getFullYear()} Kairo. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link
              to="/login"
              className={`transition-colors ${
                isDark ? "hover:text-[#F5F5F5]" : "hover:text-[#111111]"
              }`}
            >
              Log in
            </Link>
            <Link
              to="/register"
              className={`transition-colors ${
                isDark ? "hover:text-[#F5F5F5]" : "hover:text-[#111111]"
              }`}
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}


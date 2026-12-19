import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Menu, X } from "lucide-react";
import KairoLogo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "@/context/Themecontext";
import { NAV_LINKS } from "@/data/landingData";

export default function Navbar() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const { isAuthenticated, redirectTo } = useSelector((state) => state.auth);
  const dashboardPath = redirectTo || "/individual/dashboard";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? isDark
            ? "border-b border-[#27272A] bg-[#080808]/90 backdrop-blur-md"
            : "border-b border-[#E5E5E5] bg-white/90 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="animate-kairo-fade-in mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr]">
        {/* Left: Kairo Logo */}
        <a href="#" className="group flex items-center gap-2.5 justify-self-start">
          <KairoLogo
            variant="icon"
            className={`h-7 w-7 rounded-lg transition-transform duration-200 group-hover:scale-105 ${
              isDark ? "" : "invert"
            }`}
          />
          <span
            className={`text-[15.5px] font-semibold leading-none tracking-[-0.02em] transition-colors ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Kairo
          </span>
        </a>

        {/* Center: Desktop Nav Links */}
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className={`text-[13px] font-medium transition-colors duration-200 ${
                isDark
                  ? "text-[#A1A1AA] hover:text-[#F5F5F5]"
                  : "text-[#52525B] hover:text-[#111111]"
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: Actions + Theme Toggle */}
        <div className="hidden items-center gap-2.5 justify-self-end md:flex">
          {isAuthenticated ? (
            <Link
              to={dashboardPath}
              className={`inline-flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium transition-all duration-200 hover:-translate-y-0.5 ${
                isDark
                  ? "bg-[#F5F5F5] text-[#080808] hover:bg-white"
                  : "bg-[#111111] text-white hover:bg-[#242424]"
              }`}
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className={`inline-flex h-9 items-center rounded-lg px-3 text-[13px] font-medium transition-colors duration-200 ${
                  isDark
                    ? "text-[#A1A1AA] hover:text-[#F5F5F5]"
                    : "text-[#52525B] hover:text-[#111111]"
                }`}
              >
                Log in
              </Link>
              <Link
                to="/register"
                className={`inline-flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium transition-all duration-200 hover:-translate-y-0.5 ${
                  isDark
                    ? "bg-[#F5F5F5] text-[#080808] hover:bg-white"
                    : "bg-[#111111] text-white hover:bg-[#242424]"
                }`}
              >
                Get Started
              </Link>
            </>
          )}
          <ThemeToggle />
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              isDark
                ? "border-[#27272A] bg-[#111111] text-[#F5F5F5]"
                : "border-[#E5E5E5] bg-white text-[#111111]"
            }`}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className={`border-b px-5 py-4 md:hidden ${
            isDark
              ? "border-[#27272A] bg-[#0D0D0D]"
              : "border-[#E5E5E5] bg-[#F8F8F8]"
          }`}
        >
          <nav className="flex flex-col space-y-3">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`text-[14px] font-medium ${
                  isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                }`}
              >
                {link.label}
              </a>
            ))}
            <div className="flex items-center gap-3 pt-2">
              <Link
                to="/login"
                className={`flex-1 rounded-lg border py-2 text-center text-[13px] font-medium ${
                  isDark
                    ? "border-[#27272A] text-[#F5F5F5]"
                    : "border-[#E5E5E5] bg-white text-[#111111]"
                }`}
              >
                Log in
              </Link>
              <Link
                to="/register"
                className={`flex-1 rounded-lg py-2 text-center text-[13px] font-medium ${
                  isDark
                    ? "bg-[#F5F5F5] text-[#080808]"
                    : "bg-[#111111] text-white"
                }`}
              >
                Get Started
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}


import React from 'react'
import ThemeToggle from '../components/ThemeToggle'
import KairoLogo from "@/components/ui/Logo";
import LoginForm from '@/components/auth/LoginForm';
import CrmOrbitVisual from '@/components/auth/CrmOrbitVisual';
import { useTheme } from '../context/Themecontext';

export default function Login() {
    const { theme } = useTheme();
    const isDark = theme === "dark";

    return (
        <main className={`grid min-h-screen w-full overflow-x-hidden transition-colors duration-300 lg:grid-cols-[47%_53%] ${isDark ? "bg-[#090909] text-white" : "bg-[#FAFAFA] text-[#111111]"}`}>
            {/* Left brand section */}
            <section className={`relative hidden min-h-screen flex-col justify-between overflow-hidden border-r p-[62px] transition-colors duration-300 lg:flex ${isDark ? "border-white/[0.08] bg-[#090909]" : "border-[#E5E5E9] bg-[#F3F3F4]"}`}>
                {/* Top brand header */}
                <div className="animate-kairo-fade-scale mt-1 ml-1 flex items-center gap-3 transition-transform duration-200 hover:scale-[1.02]">
                    <KairoLogo variant="icon" className={`h-7 w-7 rounded-lg transition-all duration-300 ${isDark ? "" : "invert"}`} />
                    <span className={`text-[15px] font-semibold tracking-tight transition-colors duration-300 ${isDark ? "text-white" : "text-[#111111]"}`}>
                        Kairo
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wider transition-colors duration-300 ${isDark ? "border-white/10 bg-white/[0.03] text-zinc-400" : "border-[#E5E5E9] bg-white/70 text-[#66666F]"}`}>
                        CRM
                    </span>
                </div>

                {/* Center orbital CRM visualization */}
                <div className="my-auto flex items-center justify-center">
                    <CrmOrbitVisual />
                </div>

                {/* Bottom headline & description */}
                <div className="max-w-md space-y-3.5 pt-4">
                    <h1 className={`text-[36px] font-bold leading-[1.12] tracking-tight transition-colors duration-300 ${isDark ? "text-white" : "text-[#111111]"}`}>
                        Every relationship, held in
                        <br />
                        one quiet place.
                    </h1>

                    <p className={`text-[13.5px] leading-relaxed transition-colors duration-300 ${isDark ? "text-zinc-400" : "text-[#66666F]"}`}>
                        Contacts, deals and conversations for teams that sell on trust.
                        <br />
                        One account, as many workspaces as you need.
                    </p>
                </div>
            </section>

            {/* Right authentication section */}
            <section className={`relative flex min-h-screen items-center justify-center px-5 py-12 transition-colors duration-300 ${isDark ? "bg-[#090909]" : "bg-[#FAFAFA]"}`}>
                <div className="absolute right-6 top-6">
                    <ThemeToggle />
                </div>

                <LoginForm />
            </section>
        </main>
    );
}

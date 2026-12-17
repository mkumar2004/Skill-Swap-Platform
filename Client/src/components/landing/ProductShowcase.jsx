import React, { useState } from "react";
import { Check, Clock, TrendingUp, Users } from "lucide-react";
import { useTheme } from "@/context/Themecontext";
import AnimatedSection from "@/components/landing/AnimatedSection";

const TABS = ["Dashboard", "Contacts", "Lead Pipeline", "Sales Analytics"];

export default function ProductShowcase() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [activeTab, setActiveTab] = useState("Dashboard");

  return (
    <section
      id="product"
      className={`border-y px-5 py-16 transition-colors duration-300 sm:px-8 sm:py-20 ${
        isDark
          ? "border-[#27272A] bg-[#0D0D0D]"
          : "border-[#E5E5E5] bg-[#F8F8F8]"
      }`}
    >
      <div className="mx-auto max-w-[1200px]">
        <AnimatedSection className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#71717A]">
            Your Workspace
          </p>
          <h2
            className={`mt-3 text-[30px] font-semibold leading-[1.12] tracking-tight sm:text-[40px] ${
              isDark ? "text-[#F5F5F5]" : "text-[#111111]"
            }`}
          >
            Your entire business,
            <br />
            clearly organized.
          </h2>
          <p
            className={`mt-3 text-[15px] leading-relaxed ${
              isDark ? "text-[#A1A1AA]" : "text-[#52525B]"
            }`}
          >
            Discover a connected workspace where customer relationships,
            opportunities and activities stay organized.
          </p>
        </AnimatedSection>

        {/* Tabs */}
        <div className="mt-10 flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-lg border px-4 py-2 text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? isDark
                      ? "border-[#F5F5F5] bg-[#F5F5F5] text-[#080808]"
                      : "border-[#111111] bg-[#111111] text-white"
                    : isDark
                      ? "border-[#27272A] bg-[#111111] text-[#A1A1AA] hover:text-[#F5F5F5]"
                      : "border-[#E5E5E5] bg-white text-[#52525B] hover:text-[#111111]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Showcase Frame */}
        <AnimatedSection className="mt-6">
          <div
            className={`overflow-hidden rounded-2xl border shadow-xl transition-colors duration-300 ${
              isDark
                ? "border-[#27272A] bg-[#111111]"
                : "border-[#E5E5E5] bg-white"
            }`}
          >
            <div
              className={`flex items-center justify-between border-b px-5 py-3 text-[11.5px] ${
                isDark
                  ? "border-[#27272A] bg-[#0D0D0D] text-[#71717A]"
                  : "border-[#E5E5E5] bg-[#F8F8F8] text-[#71717A]"
              }`}
            >
              <span>Kairo Workspace · {activeTab}</span>
              <span>Sample data</span>
            </div>

            <div className="p-6 sm:p-8" key={activeTab}>
              {activeTab === "Dashboard" && (
                <div className="animate-kairo-fade-in">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3
                        className={`text-[18px] font-semibold ${
                          isDark ? "text-[#F5F5F5]" : "text-[#111111]"
                        }`}
                      >
                        Good morning, Alex
                      </h3>
                      <p className="text-[12.5px] text-[#71717A]">
                        You have 4 tasks and 3 meetings scheduled today.
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div
                      className={`rounded-xl border p-4 ${
                        isDark
                          ? "border-[#27272A] bg-[#0D0D0D]"
                          : "border-[#E5E5E5] bg-[#FAFAFA]"
                      }`}
                    >
                      <p className="mb-3 text-[12px] font-medium text-[#71717A]">
                        Today&apos;s tasks
                      </p>
                      <ul className="space-y-2.5 text-[12.5px]">
                        {[
                          { text: "Send revised proposal to Johnson & Co", done: false },
                          { text: "Follow up with Meridian Textiles", done: false },
                          { text: "Update deal stage: Northlight Studio", done: true },
                          { text: "Prepare Q4 pipeline review", done: false },
                        ].map((t) => (
                          <li key={t.text} className="flex items-center gap-2.5">
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                t.done
                                  ? isDark
                                    ? "border-[#F5F5F5] bg-[#F5F5F5] text-[#080808]"
                                    : "border-[#111111] bg-[#111111] text-white"
                                  : isDark
                                    ? "border-[#27272A]"
                                    : "border-[#E5E5E5] bg-white"
                              }`}
                            >
                              {t.done && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span
                              className={
                                t.done
                                  ? "line-through text-[#71717A]"
                                  : isDark
                                    ? "text-[#F5F5F5]"
                                    : "text-[#111111]"
                              }
                            >
                              {t.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div
                      className={`rounded-xl border p-4 ${
                        isDark
                          ? "border-[#27272A] bg-[#0D0D0D]"
                          : "border-[#E5E5E5] bg-[#FAFAFA]"
                      }`}
                    >
                      <p className="mb-3 text-[12px] font-medium text-[#71717A]">
                        Pending follow-ups
                      </p>
                      <div className="space-y-2.5 text-[12.5px]">
                        {[
                          { time: "09:30", title: "Discovery call with Goldleaf Health" },
                          { time: "13:00", title: "Pipeline review with sales team" },
                          { time: "16:30", title: "Demo for Lumen Robotics" },
                        ].map((m) => (
                          <div key={m.title} className="flex items-center gap-2.5">
                            <Clock className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                            <span className="text-[#71717A]">{m.time}</span>
                            <span className={isDark ? "text-[#F5F5F5]" : "text-[#111111]"}>
                              {m.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div
                      className={`rounded-xl border p-4 ${
                        isDark
                          ? "border-[#27272A] bg-[#0D0D0D]"
                          : "border-[#E5E5E5] bg-[#FAFAFA]"
                      }`}
                    >
                      <p className="mb-3 text-[12px] font-medium text-[#71717A]">
                        Team workload
                      </p>
                      <div className="space-y-3 text-[12px]">
                        {[
                          { name: "Alex Morgan", deals: "12 deals", pct: 80 },
                          { name: "Priya Nair", deals: "9 deals", pct: 60 },
                          { name: "Daniel Cho", deals: "7 deals", pct: 46 },
                        ].map((rep) => (
                          <div key={rep.name} className="space-y-1">
                            <div className="flex justify-between">
                              <span className={isDark ? "text-[#F5F5F5]" : "text-[#111111]"}>
                                {rep.name}
                              </span>
                              <span className="text-[#71717A]">{rep.deals}</span>
                            </div>
                            <div
                              className={`h-1.5 rounded-full ${
                                isDark ? "bg-[#27272A]" : "bg-[#E5E5E5]"
                              }`}
                            >
                              <div
                                className={`h-full rounded-full ${
                                  isDark ? "bg-[#F5F5F5]" : "bg-[#111111]"
                                }`}
                                style={{ width: `${rep.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "Contacts" && (
                <div className="animate-kairo-fade-in space-y-3">
                  <div className="flex items-center gap-2 text-[14px] font-semibold">
                    <Users className="h-4 w-4 text-[#71717A]" />
                    <span>Active Contacts (2,847)</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      { name: "Priya Nair", company: "Vanguard Corp", status: "Negotiation" },
                      { name: "Sam Chen", company: "Northlight Studio", status: "Qualified" },
                      { name: "Elena Rostova", company: "Meridian Textiles", status: "Proposal" },
                    ].map((c) => (
                      <div
                        key={c.name}
                        className={`rounded-xl border p-4 ${
                          isDark
                            ? "border-[#27272A] bg-[#0D0D0D]"
                            : "border-[#E5E5E5] bg-[#FAFAFA]"
                        }`}
                      >
                        <p className="font-medium">{c.name}</p>
                        <p className="text-[12px] text-[#71717A]">{c.company}</p>
                        <span
                          className={`mt-3 inline-block rounded-full border px-2.5 py-0.5 text-[11px] ${
                            isDark
                              ? "border-[#27272A] text-[#A1A1AA]"
                              : "border-[#E5E5E5] bg-white text-[#52525B]"
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "Lead Pipeline" && (
                <div className="animate-kairo-fade-in grid gap-3 sm:grid-cols-3">
                  {[
                    { stage: "Qualified", count: "18 leads", total: "$380,000" },
                    { stage: "Proposal Sent", count: "11 leads", total: "$290,000" },
                    { stage: "Negotiation", count: "6 leads", total: "$190,000" },
                  ].map((col) => (
                    <div
                      key={col.stage}
                      className={`rounded-xl border p-4 ${
                        isDark
                          ? "border-[#27272A] bg-[#0D0D0D]"
                          : "border-[#E5E5E5] bg-[#FAFAFA]"
                      }`}
                    >
                      <p className="text-[12px] text-[#71717A]">{col.stage}</p>
                      <p className="mt-1 text-[18px] font-semibold">{col.total}</p>
                      <p className="mt-1 text-[11.5px] text-[#71717A]">{col.count}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "Sales Analytics" && (
                <div className="animate-kairo-fade-in grid gap-4 sm:grid-cols-2">
                  <div
                    className={`rounded-xl border p-5 ${
                      isDark
                        ? "border-[#27272A] bg-[#0D0D0D]"
                        : "border-[#E5E5E5] bg-[#FAFAFA]"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-[12px] text-[#71717A]">
                      <TrendingUp className="h-4 w-4" />
                      <span>Quarterly Revenue Growth</span>
                    </div>
                    <p className="mt-2 text-[26px] font-semibold">+24.8%</p>
                    <p className="mt-1 text-[12px] text-[#71717A]">
                      Consistent upward trajectory across 4 consecutive quarters.
                    </p>
                  </div>
                  <div
                    className={`rounded-xl border p-5 ${
                      isDark
                        ? "border-[#27272A] bg-[#0D0D0D]"
                        : "border-[#E5E5E5] bg-[#FAFAFA]"
                    }`}
                  >
                    <p className="text-[12px] text-[#71717A]">Average Deal Cycle</p>
                    <p className="mt-2 text-[26px] font-semibold">18 days</p>
                    <p className="mt-1 text-[12px] text-[#71717A]">
                      4 days faster than previous quarter.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}


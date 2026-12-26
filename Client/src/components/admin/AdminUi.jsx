import React from "react";
import { Download, Search, X } from "lucide-react";
import { useTheme } from "@/context/Themecontext";

export function StatCard({ label, value, delta }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        isDark
          ? "border-[#27272A] bg-[#111111]"
          : "border-[#E5E5E9] bg-white"
      }`}
    >
      <p className="text-[12px] text-[#71717A]">{label}</p>
      <p className="mt-1.5 text-[24px] font-semibold tracking-tight">{value}</p>
      {delta && <p className="mt-1 text-[11.5px] text-[#71717A]">{delta}</p>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const s = String(status || "").toUpperCase();

  let tone = isDark
    ? "border-[#27272A] bg-[#161618] text-[#A1A1AA]"
    : "border-[#E5E5E9] bg-[#F4F4F5] text-[#52525B]";

  if (["ACTIVE", "VERIFIED", "SUCCESS", "RESOLVED", "HEALTHY"].includes(s)) {
    tone = isDark
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : "border-emerald-200 bg-emerald-50 text-emerald-700";
  } else if (["PENDING", "TRIALING", "IN_PROGRESS", "MEDIUM"].includes(s)) {
    tone = isDark
      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
      : "border-amber-200 bg-amber-50 text-amber-700";
  } else if (["SUSPENDED", "REJECTED", "FAILED", "CANCELLED", "HIGH"].includes(s)) {
    tone = isDark
      ? "border-red-500/30 bg-red-500/10 text-red-300"
      : "border-red-200 bg-red-50 text-red-700";
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tone}`}
    >
      {status}
    </span>
  );
}

export function exportRowsToCsv(filename, rows) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DataTableCard({
  title,
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters,
  csvFilename,
  rows = [],
  columns = [],
  onRowClick,
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      className={`overflow-hidden rounded-2xl border transition-colors ${
        isDark
          ? "border-[#27272A] bg-[#111111]"
          : "border-[#E5E5E9] bg-white"
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 ${
          isDark ? "border-[#27272A]" : "border-[#E5E5E9]"
        }`}
      >
        <h3 className="text-[14px] font-semibold">{title}</h3>
        <div className="flex flex-wrap items-center gap-2">
          {onSearchChange && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className={`h-8 rounded-lg border pl-8 pr-3 text-[12.5px] outline-none ${
                  isDark
                    ? "border-[#27272A] bg-[#161618] text-[#F5F5F5] placeholder:text-zinc-500"
                    : "border-[#E5E5E9] bg-[#FAFAFA] text-[#111111] placeholder:text-[#71717A]"
                }`}
              />
            </div>
          )}
          {filters}
          {csvFilename && (
            <button
              type="button"
              onClick={() => exportRowsToCsv(csvFilename, rows)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium transition-colors ${
                isDark
                  ? "border-[#27272A] bg-[#161618] text-[#F5F5F5] hover:bg-[#1F1F23]"
                  : "border-[#E5E5E9] bg-white text-[#111111] hover:bg-[#F4F4F5]"
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead
            className={`border-b text-[11.5px] uppercase tracking-wider text-[#71717A] ${
              isDark
                ? "border-[#27272A] bg-[#0D0D0D]"
                : "border-[#E5E5E9] bg-[#FAFAFA]"
            }`}
          >
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="whitespace-nowrap px-5 py-3 font-medium">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody
            className={`divide-y ${
              isDark ? "divide-[#27272A]" : "divide-[#E5E5E9]"
            }`}
          >
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-5 py-8 text-center text-[#71717A]"
                >
                  No records match your filters.
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr
                  key={row.id || idx}
                  onClick={() => onRowClick?.(row)}
                  className={`transition-colors ${
                    onRowClick ? "cursor-pointer" : ""
                  } ${
                    isDark ? "hover:bg-[#161618]" : "hover:bg-[#FAFAFA]"
                  }`}
                >
                  {columns.map((col) => (
                    <td key={col.key} className="whitespace-nowrap px-5 py-3">
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DetailModal({ title, data, onClose, actions }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  if (!data) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs ${
        isDark ? "bg-black/75" : "bg-black/35"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`animate-kairo-fade-scale w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
          isDark
            ? "border-[#27272A] bg-[#111111] text-[#F5F5F5]"
            : "border-[#E5E5E9] bg-white text-[#111111]"
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-[#71717A] hover:text-current"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <dl className="mt-4 space-y-2.5 text-[13px]">
          {Object.entries(data).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-current/5 pb-2">
              <dt className="capitalize text-[#71717A]">{k}</dt>
              <dd className="text-right font-medium">{String(v ?? "—")}</dd>
            </div>
          ))}
        </dl>

        {actions && <div className="mt-5 flex justify-end gap-2">{actions}</div>}
      </div>
    </div>
  );
}


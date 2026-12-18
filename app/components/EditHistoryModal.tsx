"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useTranslation, formatNumber } from "@/lib/i18n/LanguageContext";

export type EditEntry = {
  at: string;
  by?: string;
  changes: { field: string; from: any; to: any }[];
};

type Props = {
  title: string;
  edits: EditEntry[];
  /** field key → readable label */
  labels: Record<string, string>;
  onClose: () => void;
};

// Read-only list of every edit made to a record (newest first).
export default function EditHistoryModal({ title, edits, labels, onClose }: Props) {
  const { t, dir, locale } = useTranslation();

  const show = (field: string, v: any) => {
    if (v === null || v === undefined || v === "") return "—";
    if (field === "amount") return `${formatNumber(Number(v), locale)} ${t("common.riyal")}`;
    if (field === "dueDate") return new Date(v).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US");
    return String(v);
  };

  const sorted = [...edits].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-lg font-black text-slate-950">{title}</h3>
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100" aria-label={t("common.back")}>✕</button>
        </div>

        {sorted.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">{t("editing.noHistory")}</p>
        ) : (
          <ol className="space-y-3">
            {sorted.map((e, i) => (
              <li key={i} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-[11px] font-bold text-slate-500">
                  {new Date(e.at).toLocaleString(locale === "ar" ? "ar-SA" : "en-US", { dateStyle: "medium", timeStyle: "short" })}
                  {e.by ? ` · ${e.by}` : ""}
                </p>
                <ul className="space-y-1.5">
                  {e.changes.map((c, j) => (
                    <li key={j} className="text-sm text-slate-700">
                      <span className="font-bold">{labels[c.field] || c.field}: </span>
                      <span className="text-red-600 line-through decoration-red-300">{show(c.field, c.from)}</span>
                      <span className="mx-1.5 text-slate-400">{dir === "rtl" ? "←" : "→"}</span>
                      <span className="font-bold text-emerald-700">{show(c.field, c.to)}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

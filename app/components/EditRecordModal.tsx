"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState } from "react";
import { useTranslation } from "@/lib/i18n/LanguageContext";

export type EditField = {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "tel" | "textarea";
  required?: boolean;
  ltr?: boolean;
};

type Props = {
  title: string;
  fields: EditField[];
  initial: Record<string, string>;
  onClose: () => void;
  onSave: (values: Record<string, string>) => Promise<void>;
};

// Small generic "edit these fields" dialog used for invoices, payments,
// customers and suppliers.
export default function EditRecordModal({ title, fields, initial, onClose, onSave }: Props) {
  const { t, dir } = useTranslation();
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(values);
    } finally {
      setSaving(false);
    }
  };

  const input =
    "w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm sm:text-base font-medium outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100";

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6"
      >
        <h3 className="mb-1 text-lg font-black text-slate-950">{title}</h3>
        <p className="mb-4 text-xs text-slate-500">{t("editing.historyNote")}</p>

        <div className="space-y-3">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">{f.label}</label>
              {f.type === "textarea" ? (
                <textarea
                  rows={3}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                  className={input}
                />
              ) : (
                <input
                  type={f.type || "text"}
                  inputMode={f.type === "number" ? "decimal" : undefined}
                  min={f.type === "number" ? "0" : undefined}
                  step={f.type === "number" ? "any" : undefined}
                  required={f.required}
                  dir={f.ltr || f.type === "number" || f.type === "tel" ? "ltr" : undefined}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                  className={input}
                />
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? t("editing.saving") : t("common.save")}
          </button>
        </div>
      </form>
    </div>
  );
}

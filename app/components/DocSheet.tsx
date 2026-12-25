/* eslint-disable @next/next/no-img-element */
import { Tajawal } from "next/font/google";

export const docFont = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "500", "700", "800"] });

const TONES = {
  blue: { bar: "bg-blue-600", soft: "bg-blue-50 border-blue-200", text: "text-blue-700" },
  green: { bar: "bg-emerald-600", soft: "bg-emerald-50 border-emerald-200", text: "text-emerald-700" },
};

type Props = {
  id: string;
  dir: string;
  tone: keyof typeof TONES;
  shop: string;
  title: string;
  numberLabel: string;
  number?: string;
  date: string;
  info: [string, string | undefined | null][];
  head?: string[];
  rows?: string[][];
  totalLabel: string;
  total: string;
  currency: string;
  notes?: [string, string];
  signatures: string[];
  footer: string;
};

export default function DocSheet(p: Props) {
  const c = TONES[p.tone];
  return (
    <div className="mx-auto max-w-xl px-3 sm:px-6 print:max-w-none print:px-0">
      <div id={p.id} dir={p.dir} className={docFont.className + " overflow-hidden rounded-2xl bg-white text-slate-900 shadow-xl print:rounded-none print:shadow-none"}>
        <div className={"h-2 " + c.bar} />
        <div className="space-y-5 p-5 sm:p-8">
          <header className="flex items-start justify-between gap-3 border-b-2 border-slate-900 pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <img src="/logo_ar.png" alt="" className="h-12 w-auto" />
              <p className="min-w-0 break-words text-lg font-extrabold">{p.shop}</p>
            </div>
            <div className="shrink-0 text-end">
              <p className={"text-base sm:text-xl font-extrabold " + c.text}>{p.title}</p>
              <p className="text-xs text-slate-500">{p.numberLabel}: <bdi className="font-bold text-slate-900">#{p.number}</bdi></p>
              <p className="text-xs text-slate-500">{p.date}</p>
            </div>
          </header>

          <section className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-slate-50 p-4">
            {p.info.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="min-w-0">
                <p className="text-xs font-medium text-slate-500">{k}</p>
                <p className="break-words text-base font-bold"><bdi>{v}</bdi></p>
              </div>
            ))}
          </section>

          {p.rows && (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className={"text-white " + c.bar}>
                  {p.head?.map((h, i) => <th key={i} className="px-2 py-2.5 text-start font-bold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {p.rows.map((r, i) => (
                  <tr key={i} className={"border-b border-slate-200 " + (i % 2 ? "bg-slate-50" : "")}>
                    {r.map((v, k) => <td key={k} className={"break-words px-2 py-3 align-top " + (k === 0 || k === r.length - 1 ? "font-bold" : "text-slate-600")}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <section className={"flex items-center justify-between gap-3 rounded-xl border-2 p-4 " + c.soft}>
            <p className="text-base font-bold">{p.totalLabel}</p>
            <p className={"text-3xl font-extrabold " + c.text}>{p.total} <span className="text-sm">{p.currency}</span></p>
          </section>

          {p.notes && p.notes[1] && (
            <section className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">{p.notes[0]}</p>
              <p className="break-words text-sm">{p.notes[1]}</p>
            </section>
          )}

          <section className="grid grid-cols-2 gap-8 pt-6">
            {p.signatures.map((s) => (
              <p key={s} className="border-t border-dashed border-slate-400 pt-2 text-center text-xs text-slate-500">{s}</p>
            ))}
          </section>

          <p className="border-t border-slate-200 pt-4 text-center text-xs text-slate-500">{p.footer}</p>
        </div>
      </div>
    </div>
  );
}

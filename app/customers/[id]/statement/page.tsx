/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";
import { useTranslation, formatNumber } from "@/lib/i18n/LanguageContext";
import { docFont } from "@/app/components/DocSheet";
import { shownItems } from "@/lib/invoiceItems";
import { saveBlob } from "@/lib/saveFile";

const AR = { title: "كشف حساب", from: "من تاريخ", to: "إلى تاريخ", opening: "رصيد سابق", invoices: "إجمالي الفواتير", paid: "إجمالي المدفوع", balance: "الرصيد المستحق", invoice: "فاتورة", payment: "دفعة", send: "تنزيل / إرسال PDF", wait: "جاري التجهيز...", empty: "لا توجد عمليات في هذه الفترة", back: "رجوع", fail: "تعذّر تجهيز الملف", after: "الرصيد", date: "التاريخ", desc: "البيان", debit: "مدين", credit: "دائن", customer: "العميل", phone: "رقم الجوال", period: "الفترة", all: "كل العمليات" };
const EN: typeof AR = { title: "Account statement", from: "From", to: "To", opening: "Previous balance", invoices: "Total invoices", paid: "Total paid", balance: "Balance due", invoice: "Invoice", payment: "Payment", send: "Download / send PDF", wait: "Preparing...", empty: "No transactions in this period", back: "Back", fail: "Could not create the file", after: "Balance", date: "Date", desc: "Details", debit: "Debit", credit: "Credit", customer: "Customer", phone: "Phone", period: "Period", all: "All transactions" };

type Line = { id: string; date: string; title: string; items: string[]; debit: number; credit: number; balance: number };

const day = (d: string) => new Date(d).toLocaleDateString("en-CA"); // yyyy-mm-dd, local time

export default function StatementPage() {
  const id = useParams().id as string;
  const { data: session } = useSession();
  const { t, dir, locale } = useTranslation();
  const x = locale === "ar" ? AR : EN;
  const [customer, setCustomer] = useState<any>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const sheets = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/customers/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(setCustomer)
      .catch(() => {});
  }, [id]);

  if (!customer) return <p dir={dir} className="py-20 text-center">{t("common.loading")}</p>;

  const money = (v: number) => formatNumber(Math.round(v * 100) / 100, locale);
  let running = 0, opening = 0, invoices = 0, paid = 0;
  const lines: Line[] = [];
  [...(customer.transactions || [])]
    .sort((a, b) => +new Date(a.date) - +new Date(b.date))
    .forEach((tx) => {
      const isPay = tx.type === "سند";
      const amount = Number(tx.amount || 0);
      running += isPay ? -amount : amount;
      if (from && day(tx.date) < from) { opening = running; return; }
      if (to && day(tx.date) > to) return;
      if (isPay) paid += amount; else invoices += amount;
      const items = isPay ? [] : shownItems(tx).map((i) => (i.qty === 1 ? `${i.name} — ${money(i.price)}` : `${i.name} — ${money(i.qty)} × ${money(i.price)}`));
      // very long invoices continue on extra rows so a page never overflows
      for (let k = 0; k === 0 || k < items.length; k += 15) {
        lines.push({
          id: `${tx._id}-${k}`,
          date: new Date(tx.date).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US"),
          title: `${isPay ? x.payment : x.invoice} #${String(tx._id).slice(-6).toUpperCase()}`,
          items: items.slice(k, k + 15),
          debit: !isPay && k === 0 ? amount : 0,
          credit: isPay ? amount : 0,
          balance: running,
        });
      }
    });

  const summary = [
    [x.opening, opening],
    [x.invoices, invoices],
    [x.paid, paid],
    [x.balance, opening + invoices - paid],
  ] as const;

  const totals = (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {summary.map(([label, v], i) => (
        <div key={label} className={`rounded-xl p-3 ${i === 3 ? "bg-slate-900 text-white" : "bg-slate-100"}`}>
          <p className="text-xs opacity-70">{label}</p>
          <p className="text-lg font-black">{money(v)} {t("common.riyal")}</p>
        </div>
      ))}
    </div>
  );

  const table = (list: Line[]) => (
    <table className="w-full table-fixed border-collapse text-[13px]">
      <colgroup><col className="w-[92px]" /><col /><col className="w-[90px]" /><col className="w-[90px]" /><col className="w-[100px]" /></colgroup>
      <thead>
        <tr className="bg-blue-600 text-white">
          {[x.date, x.desc, x.debit, x.credit, x.after].map((h) => <th key={h} className="px-2 py-2.5 text-start font-bold">{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {list.map((l, i) => (
          <tr key={l.id} className={`border-b border-slate-200 align-top ${i % 2 ? "bg-slate-50" : "bg-white"}`}>
            <td className="px-2 py-2 text-slate-500">{l.date}</td>
            <td className="break-words px-2 py-2">
              <p className="font-bold">{l.title}</p>
              {l.items.map((it, k) => <p key={k} className="text-[12px] text-slate-500">{it}</p>)}
            </td>
            <td className="px-2 py-2 font-bold text-red-600">{l.debit ? money(l.debit) : "—"}</td>
            <td className="px-2 py-2 font-bold text-emerald-600">{l.credit ? money(l.credit) : "—"}</td>
            <td className="px-2 py-2 font-black">{money(l.balance)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  // Fill A4 pages by estimated row height (first page also holds the summary).
  const pages: Line[][] = [[]];
  let used = 0;
  lines.forEach((l) => {
    const h = 38 + l.items.length * 19;
    if (used + h > (pages.length === 1 ? 660 : 850) && used) { pages.push([]); used = 0; }
    pages[pages.length - 1].push(l);
    used += h;
  });

  const download = async () => {
    setBusy(true);
    try {
      const { toPng } = await import("html-to-image");
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const nodes = Array.from(sheets.current!.children) as HTMLElement[];
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        const img = await toPng(el, { pixelRatio: 2, backgroundColor: "#ffffff" });
        const scale = Math.min(210 / el.offsetWidth, 297 / el.offsetHeight);
        if (i) pdf.addPage();
        pdf.addImage(img, "PNG", (210 - el.offsetWidth * scale) / 2, 0, el.offsetWidth * scale, el.offsetHeight * scale, undefined, "FAST");
      }
      const blob = pdf.output("blob");
      await saveBlob(blob, `statement-${id.slice(-6)}.pdf`);
    } catch (err) {
      console.error(err);
      toast.error(x.fail);
    } finally {
      setBusy(false);
    }
  };

  const shop = (session?.user as any)?.shopName || t("common.appName");

  return (
    <div dir={dir} className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-2xl sm:rounded-[2rem] border border-slate-200 bg-white p-4 sm:p-6 shadow-lg shadow-slate-200/70">
        <div className="min-w-0">
          <h1 className="text-2xl font-black">{x.title}</h1>
          <p className="truncate text-slate-600">{customer.name}</p>
        </div>
        <Link href={`/customers/${id}`} className="shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-2 font-bold">{x.back}</Link>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {([[x.from, from, setFrom], [x.to, to, setTo]] as const).map(([label, value, setter]) => (
          <label key={label} className="min-w-0 text-xs font-bold text-slate-500">
            {label}
            <input type="date" value={value} onChange={(e) => setter(e.target.value)} className="mt-1 block w-full min-w-0 rounded-xl border border-slate-300 bg-white px-2 py-2.5 text-base" />
          </label>
        ))}
      </div>
      {totals}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/70">
        {lines.length ? <div className="min-w-[560px]">{table(lines)}</div> : <p className="p-8 text-center text-slate-500">{x.empty}</p>}
      </div>
      <button onClick={download} disabled={busy} className="w-full rounded-xl sm:rounded-2xl bg-blue-600 py-4 font-bold text-white shadow-lg shadow-blue-500/25 hover:bg-blue-700 disabled:opacity-60">{busy ? x.wait : `📥 ${x.send}`}</button>

      {/* off-screen A4 pages: same layout on every screen size */}
      <div aria-hidden className="fixed top-0 -left-[10000px]">
        <div ref={sheets}>
          {pages.map((page, i) => (
            <div key={i} dir={dir} className={`${docFont.className} flex h-auto min-h-[1122px] w-[794px] flex-col bg-white text-slate-900`}>
              <div className="h-2 bg-gradient-to-l from-blue-600 to-indigo-600" />
              <div className="flex-1 space-y-4 p-10">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-3">
                    <img src="/logo_ar.png" alt="" className="h-14 w-auto" />
                    <div>
                      <p className="text-lg font-black">{shop}</p>
                      <p className="text-xs text-slate-400">{x.title}</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-500">{new Date().toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US")}</p>
                </div>
                {i === 0 && (
                  <>
                    <div className="grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4">
                      {[[x.customer, customer.name], [x.phone, customer.phone], [x.period, from || to ? `${from || "…"} — ${to || "…"}` : x.all]].map(([k, v]) => (
                        <div key={k} className="min-w-0">
                          <p className="text-xs font-bold text-slate-400">{k}</p>
                          <p className="break-words text-sm font-bold"><bdi>{v}</bdi></p>
                        </div>
                      ))}
                    </div>
                    {totals}
                  </>
                )}
                <div className="overflow-hidden rounded-xl border border-slate-200">{table(page)}</div>
              </div>
              <p className="border-t border-slate-100 px-10 py-4 text-center text-xs text-slate-400">{shop} • {i + 1} / {pages.length}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

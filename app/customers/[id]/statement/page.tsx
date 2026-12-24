/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";
import { useTranslation, formatNumber } from "@/lib/i18n/LanguageContext";
import { shownItems } from "@/lib/invoiceItems";
import { saveBlob } from "@/lib/saveFile";

const AR = { title: "كشف حساب", from: "من تاريخ", to: "إلى تاريخ", opening: "رصيد سابق", invoices: "إجمالي الفواتير", paid: "إجمالي المدفوع", balance: "الرصيد المستحق", invoice: "فاتورة", payment: "دفعة", send: "تنزيل / إرسال PDF", wait: "جاري التجهيز...", empty: "لا توجد عمليات في هذه الفترة", back: "رجوع", fail: "تعذّر تجهيز الملف", after: "الرصيد" };
const EN: typeof AR = { title: "Account statement", from: "From", to: "To", opening: "Previous balance", invoices: "Total invoices", paid: "Total paid", balance: "Balance due", invoice: "Invoice", payment: "Payment", send: "Download / send PDF", wait: "Preparing...", empty: "No transactions in this period", back: "Back", fail: "Could not create the file", after: "Balance" };

type Line = { text: string; amount?: string; balance?: string; sub?: boolean };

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
      lines.push({
        text: `${new Date(tx.date).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US")} - ${isPay ? x.payment : x.invoice} #${String(tx._id).slice(-6).toUpperCase()}`,
        amount: `${isPay ? "−" : "+"}${money(amount)}`,
        balance: money(running),
      });
      if (!isPay) shownItems(tx).forEach((i) => lines.push({ sub: true, text: `${i.name} (${money(i.qty)} × ${money(i.price)})`, amount: money(i.qty * i.price) }));
    });

  const summary = [
    [x.opening, opening],
    [x.invoices, invoices],
    [x.paid, paid],
    [x.balance, opening + invoices - paid],
  ] as const;

  const rows = (list: Line[]) => list.map((l, i) => (
    <div key={i} className={`flex items-start gap-3 px-3 py-2 ${l.sub ? "text-sm text-slate-600" : "border-t border-slate-200 bg-slate-50 font-bold"}`}>
      <span className="min-w-0 flex-1 break-words">{l.text}</span>
      <span className="shrink-0 text-end">
        {l.amount}
        {l.balance && <span className="block text-xs font-medium text-slate-500">{x.after}: {l.balance}</span>}
      </span>
    </div>
  ));

  const totals = (
    <div className="grid grid-cols-2 gap-2">
      {summary.map(([label, v], i) => (
        <div key={label} className={`rounded-xl p-3 ${i === 3 ? "bg-slate-900 text-white" : "bg-slate-100"}`}>
          <p className="text-xs opacity-70">{label}</p>
          <p className="text-lg font-black">{money(v)} {t("common.riyal")}</p>
        </div>
      ))}
    </div>
  );

  // Split into A4 pages so no row is cut in half.
  const pages: Line[][] = [];
  for (let i = 0; i === 0 || i < lines.length; i += 18) pages.push(lines.slice(i, i + 18));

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
    <div dir={dir} className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3">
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
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {lines.length ? rows(lines) : <p className="p-8 text-center text-slate-500">{x.empty}</p>}
      </div>
      <button onClick={download} disabled={busy} className="w-full rounded-xl bg-blue-600 py-4 font-bold text-white disabled:opacity-60">{busy ? x.wait : x.send}</button>

      {/* off-screen A4 pages: same layout on every screen size */}
      <div aria-hidden className="fixed top-0 -left-[10000px]">
        <div ref={sheets}>
          {pages.map((page, i) => (
            <div key={i} dir={dir} className="w-[794px] min-h-[1122px] space-y-4 bg-white p-10 text-slate-900">
              <div className="flex justify-between border-b-4 border-blue-600 pb-3">
                <div>
                  <p className="text-2xl font-black">{shop}</p>
                  <p>{x.title}: {customer.name} <span dir="ltr">{customer.phone}</span></p>
                </div>
                <p className="text-sm text-slate-500">{new Date().toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US")} ({i + 1}/{pages.length})</p>
              </div>
              {i === 0 && totals}
              <div>{rows(page)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";
import { useTranslation, formatNumber, translateApiError } from "@/lib/i18n/LanguageContext";
import { cleanItems, itemsTotal } from "@/lib/invoiceItems";

const AR = { title: "فاتورة جديدة", items: "الأصناف", name: "اسم الصنف", qty: "الكمية", price: "سعر الوحدة", add: "+ إضافة صنف", remove: "حذف", customer: "العميل", search: "ابحث بالاسم أو الجوال", newC: "+ عميل جديد", old: "اختيار عميل سابق", cname: "اسم العميل", phone: "رقم الجوال", change: "تغيير", total: "الإجمالي", save: "إصدار الفاتورة", saving: "جاري الحفظ...", needItems: "أكمل اسم وكمية وسعر كل صنف", needCustomer: "اختر العميل أو أدخل اسمه وجواله", none: "لا يوجد عميل بهذا الاسم" };
const EN: typeof AR = { title: "New invoice", items: "Items", name: "Item name", qty: "Qty", price: "Unit price", add: "+ Add item", remove: "Remove", customer: "Customer", search: "Search by name or phone", newC: "+ New customer", old: "Pick existing customer", cname: "Customer name", phone: "Phone number", change: "Change", total: "Total", save: "Issue invoice", saving: "Saving...", needItems: "Complete name, quantity and price for every item", needCustomer: "Pick a customer or enter name and phone", none: "No matching customer" };

const input = "w-full min-w-0 rounded-xl sm:rounded-2xl border border-slate-300 bg-slate-50 px-3 sm:px-4 py-3 sm:py-4 text-base font-medium outline-none transition-all placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100";
const label = "mb-2 block text-xs sm:text-sm font-bold text-slate-600";
const blank = () => ({ name: "", qty: "1", price: "" });

export default function NewInvoicePage() {
  const router = useRouter();
  const { status } = useSession();
  const { t, dir, locale } = useTranslation();
  const x = locale === "ar" ? AR : EN;

  const [rows, setRows] = useState([blank()]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [picked, setPicked] = useState<any>(null);
  const [isNew, setIsNew] = useState(false);
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    if (status !== "authenticated") return;
    fetch("/api/customers")
      .then((r) => r.json())
      .then((list) => {
        if (!Array.isArray(list)) return;
        setCustomers(list);
        const id = new URLSearchParams(window.location.search).get("customer");
        setPicked((p: any) => p || list.find((c) => c._id === id) || null);
      })
      .catch(() => {});
  }, [status, router]);

  const items = cleanItems(rows);
  const total = itemsTotal(items);
  const matches = customers.filter((c) => (c.name + " " + c.phone).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6);
  const set = (i: number, key: string, v: string) => setRows(rows.map((r, n) => (n === i ? { ...r, [key]: v } : r)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length !== rows.length) return toast.error(x.needItems);
    if (!picked && !(isNew && name.trim() && phone.trim())) return toast.error(x.needCustomer);
    setSaving(true);
    const post = async (url: string, body: unknown) => {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(translateApiError(t, data.error, data.vars));
      return data;
    };
    try {
      let customer = picked;
      if (!customer) {
        customer = await post("/api/customers", { name, phone });
        setPicked(customer); // a retry must not create the customer twice
      }
      const invoice = await post("/api/invoices", { customerId: customer._id, items });
      router.push(`/invoices/${invoice._id}`);
    } catch (err: any) {
      toast.error(err.message);
      setSaving(false);
    }
  };

  const preset = (text: string) => {
    const i = rows.findIndex((r) => !r.name.trim());
    if (i >= 0) set(i, "name", text);
    else setRows([...rows, { ...blank(), name: text }]);
  };

  return (
    <main dir={dir} className="relative min-h-screen overflow-hidden bg-slate-50 py-6 sm:py-10 text-slate-900">
      <div className="absolute end-0 top-20 h-56 w-56 sm:h-72 sm:w-72 rounded-full bg-blue-100/60 blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 start-0 h-56 w-56 sm:h-72 sm:w-72 rounded-full bg-red-100/40 blur-3xl pointer-events-none" />
      <div className="container relative z-10 mx-auto max-w-6xl px-3 sm:px-6">
        <section className="mb-5 sm:mb-8 overflow-hidden rounded-2xl sm:rounded-[2rem] border border-slate-200 bg-white shadow-lg sm:shadow-xl shadow-slate-200/70">
          <div className="relative p-4 sm:p-8 md:p-10">
            <div className="absolute start-0 top-0 h-20 w-20 sm:h-32 sm:w-32 rounded-ee-[2rem] sm:rounded-ee-[4rem] bg-blue-50" />
            <div className="absolute bottom-0 end-0 h-20 w-20 sm:h-32 sm:w-32 rounded-ss-[2rem] sm:rounded-ss-[4rem] bg-red-50" />
            <div className="relative flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <span className="mb-2 sm:mb-4 inline-flex rounded-full bg-red-50 px-3 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-bold text-red-600">{t("invoicePage.badge")}</span>
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-semibold leading-tight text-slate-950">{t("invoicePage.title")}</h1>
                <p className="mt-2 sm:mt-3 text-sm sm:text-base lg:text-lg leading-relaxed text-slate-600">{t("invoicePage.subtitle")}</p>
              </div>
              <Link href="/customers" className="inline-flex items-center justify-center rounded-xl sm:rounded-2xl border border-slate-300 bg-white px-4 sm:px-6 py-3 sm:py-4 text-sm sm:text-base font-bold text-slate-700 transition-all hover:-translate-y-1 hover:bg-slate-50 whitespace-nowrap">
                {t("customerNew.back")} <span className="ms-1 sm:ms-2">←</span>
              </Link>
            </div>
          </div>
        </section>

        <section className="grid gap-5 sm:gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="hidden rounded-[2rem] bg-gradient-to-br from-red-500 to-rose-600 p-8 text-white shadow-xl lg:flex lg:flex-col lg:justify-between">
            <div>
              <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-3xl ring-1 ring-white/20">📄</div>
              <h2 className="text-3xl font-semibold leading-tight text-white">{t("invoicePage.sideTitle")}</h2>
              <p className="mt-4 leading-relaxed text-red-100">{t("invoicePage.sideDesc")}</p>
            </div>
            <div className="space-y-3">
              <div className="rounded-2xl bg-white/15 p-4 ring-1 ring-white/20">
                <p className="text-sm font-semibold text-red-100">{t("invoicePage.autoStep")}</p>
                <p className="mt-1.5 text-xl font-semibold">{t("invoicePage.autoStepDesc")}</p>
              </div>
              <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-2xl">
                <p className="text-sm font-semibold text-slate-500">{t("invoicePage.afterSaveStep")}</p>
                <p className="mt-1.5 text-xl font-semibold">{t("invoicePage.afterSaveStepDesc")}</p>
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl sm:rounded-[2rem] border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-lg sm:shadow-xl shadow-slate-200/70">
            <div className="mb-5 sm:mb-8 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-2xl sm:rounded-3xl bg-red-50 text-3xl sm:text-4xl">📄</div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-950">{t("invoicePage.formTitle")}</h2>
            </div>
            <form onSubmit={submit} noValidate className="space-y-4 sm:space-y-6">
      <div>
        <p className={label}>{x.items}</p>
        <div className="divide-y divide-slate-100">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 py-3 sm:grid-cols-[2fr_80px_120px_auto]">
              <input aria-label={x.name} placeholder={x.name} value={r.name} onChange={(e) => set(i, "name", e.target.value)} className={`${input} col-span-3 sm:col-span-1`} />
              <input aria-label={x.qty} placeholder={x.qty} type="number" inputMode="decimal" min="0" step="any" value={r.qty} onChange={(e) => set(i, "qty", e.target.value)} className={input} />
              <input aria-label={x.price} placeholder={x.price} type="number" inputMode="decimal" min="0" step="any" value={r.price} onChange={(e) => set(i, "price", e.target.value)} className={input} />
              <button type="button" aria-label={x.remove} disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, n) => n !== i))} className="w-11 rounded-xl bg-red-50 text-red-600 disabled:opacity-30">✕</button>
            </div>
          ))}
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((k) => (
            <button key={k} type="button" onClick={() => preset(t(`invoicePage.quickDesc${k}`))} className="rounded-lg sm:rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-blue-200 hover:bg-blue-50">
              {t(`invoicePage.quickDesc${k}`)}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setRows([...rows, blank()])} className="w-full rounded-xl border border-dashed border-blue-300 py-3 font-bold text-blue-700">{x.add}</button>
      </div>

      <div className="space-y-2">
        <p className={label}>{x.customer}</p>
        {picked ? (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-blue-50 p-3">
            <span className="min-w-0 truncate font-bold">{picked.name} <span dir="ltr" className="font-medium text-slate-500">{picked.phone}</span></span>
            <button type="button" onClick={() => { setPicked(null); setIsNew(false); }} className="shrink-0 text-sm font-bold text-blue-700">{x.change}</button>
          </div>
        ) : isNew ? (
          <>
            <input placeholder={x.cname} value={name} onChange={(e) => setName(e.target.value)} className={input} />
            <input placeholder={x.phone} type="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} className={input} />
          </>
        ) : (
          <>
            <input placeholder={x.search} value={q} onChange={(e) => setQ(e.target.value)} className={input} />
            {matches.map((c) => (
              <button key={c._id} type="button" onClick={() => setPicked(c)} className="flex w-full justify-between gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-slate-50">
                <span className="truncate font-bold">{c.name}</span>
                <span dir="ltr" className="text-slate-500">{c.phone}</span>
              </button>
            ))}
            {!matches.length && <p className="text-sm text-slate-500">{x.none}</p>}
          </>
        )}
        {!picked && (
          <button type="button" onClick={() => { setIsNew(!isNew); setName(q); }} className="text-sm font-bold text-blue-700">{isNew ? x.old : x.newC}</button>
        )}
      </div>

              <div className="flex items-center justify-between rounded-xl sm:rounded-2xl border border-red-200 bg-red-50 p-4">
                <span className="font-bold text-slate-600">{x.total}</span>
                <span className="text-2xl font-black text-red-600">{formatNumber(total, locale)} {t("customers.riyal")}</span>
              </div>
              <button type="submit" disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl sm:rounded-2xl bg-red-600 px-8 py-4 sm:py-5 text-sm sm:text-lg font-bold text-white shadow-lg sm:shadow-xl shadow-red-500/25 transition-all hover:-translate-y-1 hover:bg-red-700 disabled:opacity-70">
                <span>📄</span> {saving ? x.saving : x.save}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}

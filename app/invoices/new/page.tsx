/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { useTranslation, formatNumber, translateApiError } from "@/lib/i18n/LanguageContext";
import { cleanItems, itemsTotal } from "@/lib/invoiceItems";

const AR = { title: "فاتورة جديدة", items: "الأصناف", name: "اسم الصنف", qty: "الكمية", price: "سعر الوحدة", add: "+ إضافة صنف", remove: "حذف", customer: "العميل", search: "ابحث بالاسم أو الجوال", newC: "+ عميل جديد", old: "اختيار عميل سابق", cname: "اسم العميل", phone: "رقم الجوال", change: "تغيير", total: "الإجمالي", save: "إصدار الفاتورة", saving: "جاري الحفظ...", needItems: "أكمل اسم وكمية وسعر كل صنف", needCustomer: "اختر العميل أو أدخل اسمه وجواله", none: "لا يوجد عميل بهذا الاسم" };
const EN: typeof AR = { title: "New invoice", items: "Items", name: "Item name", qty: "Qty", price: "Unit price", add: "+ Add item", remove: "Remove", customer: "Customer", search: "Search by name or phone", newC: "+ New customer", old: "Pick existing customer", cname: "Customer name", phone: "Phone number", change: "Change", total: "Total", save: "Issue invoice", saving: "Saving...", needItems: "Complete name, quantity and price for every item", needCustomer: "Pick a customer or enter name and phone", none: "No matching customer" };

const input = "w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 px-3 py-3 text-base outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100";
const card = "rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";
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

  return (
    <form onSubmit={submit} dir={dir} noValidate className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl sm:text-3xl font-black">{x.title}</h1>

      <section className={card}>
        <h2 className="mb-3 font-bold">{x.items}</h2>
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
        <button type="button" onClick={() => setRows([...rows, blank()])} className="w-full rounded-xl border border-dashed border-blue-300 py-3 font-bold text-blue-700">{x.add}</button>
      </section>

      <section className={`${card} space-y-2`}>
        <h2 className="font-bold">{x.customer}</h2>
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
      </section>

      <div className="sticky bottom-[calc(84px+env(safe-area-inset-bottom))] lg:bottom-4 flex items-center justify-between gap-3 rounded-2xl bg-slate-900 p-3 text-white">
        <div>
          <p className="text-xs text-slate-400">{x.total}</p>
          <p className="text-xl font-black">{formatNumber(total, locale)} {t("common.riyal")}</p>
        </div>
        <button disabled={saving} className="rounded-xl bg-blue-600 px-5 py-3 font-bold disabled:opacity-60">{saving ? x.saving : x.save}</button>
      </div>
    </form>
  );
}

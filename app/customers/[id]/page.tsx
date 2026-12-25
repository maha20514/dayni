/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useTranslation, formatNumber, translateApiError } from "@/lib/i18n/LanguageContext";
import EditRecordModal, { EditField } from "@/app/components/EditRecordModal";
import EditHistoryModal from "@/app/components/EditHistoryModal";

export default function CustomerDetails() {
  const params = useParams();
  const id = params.id as string;
  const { t, dir, locale } = useTranslation();

  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading]   = useState(true);

  const fetchCustomer = useCallback(async () => {
    try {
      const res = await fetch(`/api/customers/${id}`, { cache: "no-store" });
      if (!res.ok) { setCustomer(null); return; }
      const data = await res.json();
      setCustomer(data);
    } catch (error) {
      console.error("Error fetching customer:", error);
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id) fetchCustomer();
  }, [id, fetchCustomer]);

  // What is being edited / whose history is open (null = nothing).
  const [editTarget, setEditTarget] = useState<{ kind: "customer" | "invoice" | "payment"; tx?: any } | null>(null);
  const [historyTarget, setHistoryTarget] = useState<{ title: string; edits: any[] } | null>(null);

  const labels: Record<string, string> = {
    amount: t("editing.fieldAmount"),
    description: t("editing.fieldDescription"),
    name: t("editing.fieldName"),
    phone: t("editing.fieldPhone"),
  };

  const editConfig = (): { title: string; url: string; fields: EditField[]; initial: Record<string, string> } | null => {
    if (!editTarget) return null;
    if (editTarget.kind === "customer") {
      return {
        title: t("editing.editCustomer"),
        url: `/api/customers/${id}`,
        fields: [
          { key: "name", label: labels.name, required: true },
          { key: "phone", label: labels.phone, type: "tel", required: true },
        ],
        initial: { name: customer.name || "", phone: customer.phone || "" },
      };
    }
    const tx = editTarget.tx;
    if (editTarget.kind === "invoice") {
      return {
        title: t("editing.editInvoice"),
        url: `/api/invoices/${tx._id}`,
        fields: [
          { key: "amount", label: labels.amount, type: "number", required: true },
          { key: "description", label: labels.description, required: true },
        ],
        initial: { amount: String(tx.amount ?? ""), description: tx.description || "" },
      };
    }
    return {
      title: t("editing.editReceipt"),
      url: `/api/payments/${tx._id}`,
      fields: [{ key: "amount", label: labels.amount, type: "number", required: true }],
      initial: { amount: String(tx.amount ?? "") },
    };
  };

  const saveEdit = async (url: string, values: Record<string, string>) => {
    const body: Record<string, any> = { ...values };
    if ("amount" in body) {
      body.amount = Number(body.amount);
      if (!(body.amount > 0)) { toast.error(t("editing.invalidAmount")); return; }
    }
    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(translateApiError(t, data.error)); return; }
      toast.success(data.unchanged ? t("editing.unchanged") : t("editing.saved"));
      setEditTarget(null);
      await fetchCustomer();
    } catch {
      toast.error(t("editing.editFailed"));
    }
  };

  const fmt = (v: number) => formatNumber(v, locale);

  if (loading) {
    return (
      <main dir={dir} className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 text-center shadow-xl">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="text-base font-bold text-slate-800">{t("common.loading")}</p>
        </div>
      </main>
    );
  }

  if (!customer) {
    return (
      <main dir={dir} className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-center">
          <div className="mb-4 text-5xl sm:text-6xl">😔</div>
          <h2 className="text-xl sm:text-3xl font-bold text-slate-900">{t("customerDetail.notFoundTitle")}</h2>
          <p className="mt-2 sm:mt-3 text-sm sm:text-base text-slate-500">{t("customerDetail.notFoundDesc")}</p>
          <Link href="/customers" className="mt-5 inline-flex items-center rounded-xl sm:rounded-2xl bg-blue-600 px-5 sm:px-6 py-2.5 sm:py-3 text-sm font-bold text-white hover:bg-blue-700">
            {t("customerDetail.backToCustomersFull")}
          </Link>
        </div>
      </main>
    );
  }

  const renderEditBtns = (tx: any, isPay: boolean) => (
    <>
      <button
        onClick={() => setHistoryTarget({ title: t("editing.historyOf"), edits: tx.edits })}
        title={t("editing.history")}
        className={`w-14 shrink-0 rounded-lg border border-amber-200 bg-amber-50 py-1 text-[10px] font-black text-amber-700 hover:bg-amber-100 ${(tx.edits?.length ?? 0) > 0 ? "" : "invisible hidden md:block"}`}
      >
        {t("editing.edited")}
      </button>
      <button
        onClick={() => setEditTarget({ kind: isPay ? "payment" : "invoice", tx })}
        title={t("editing.edit")}
        className="shrink-0 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl border border-slate-200 bg-white text-sm transition hover:-translate-y-0.5 hover:shadow-sm"
      >
        ✏️
      </button>
    </>
  );

  const totalDebt    = Number(customer.totalDebt || 0);
  const transactions = customer.transactions || [];
  const paymentsCount = transactions.filter((t2: any) => t2.type === "سند" || t2.type === "دفعة").length;
  const invoicesCount = transactions.length - paymentsCount;

  return (
    <main dir={dir} className="relative min-h-screen overflow-hidden bg-slate-50 py-4 sm:py-6 lg:py-10 text-slate-900">
      <div className="absolute end-0 top-20 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 start-0 h-72 w-72 rounded-full bg-emerald-100/50 blur-3xl pointer-events-none" />

      <div className="container relative z-10 mx-auto max-w-6xl px-3 sm:px-6">

        {/* ── HEADER ── */}
        <section className="mb-4 sm:mb-6 lg:mb-8 overflow-hidden rounded-2xl sm:rounded-[2rem] border border-slate-200 bg-white shadow-lg shadow-slate-200/70">
          <div className="relative p-4 sm:p-6 lg:p-10">
            <div className="absolute start-0 top-0 h-16 w-16 sm:h-24 sm:w-24 lg:h-32 lg:w-32 rounded-ee-[2rem] lg:rounded-ee-[4rem] bg-blue-50" />
            <div className="absolute bottom-0 end-0 h-16 w-16 sm:h-24 sm:w-24 lg:h-32 lg:w-32 rounded-ss-[2rem] lg:rounded-ss-[4rem] bg-emerald-50" />

            <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

              {/* Avatar + name */}
              <div className="flex items-center gap-3 sm:gap-4 lg:gap-5">
                <div className="flex h-14 w-14 sm:h-16 sm:w-16 lg:h-20 lg:w-20 shrink-0 items-center justify-center rounded-2xl sm:rounded-3xl bg-blue-600 text-2xl sm:text-3xl lg:text-4xl font-black text-white shadow-xl shadow-blue-500/25">
                  {customer.name?.[0] || "؟"}
                </div>
                <div>
                  <span className="mb-1 inline-flex rounded-full bg-blue-50 px-3 py-1 text-[10px] sm:text-xs font-bold text-blue-700">
                    {t("customerDetail.badge")}
                  </span>
                  <h1 className="text-lg sm:text-2xl lg:text-4xl font-black text-slate-950 leading-tight">
                    {customer.name}
                  </h1>
                  <p className="mt-1 flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
                      </svg>
                    </span>
                    <bdi dir="ltr" className="font-bold tracking-wide">{customer.phone}</bdi>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      onClick={() => setEditTarget({ kind: "customer" })}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-[11px] sm:text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      ✏️ {t("editing.edit")}
                    </button>
                    {(customer.edits?.length ?? 0) > 0 && (
                      <button
                        onClick={() => setHistoryTarget({ title: `${t("editing.historyOf")} — ${customer.name}`, edits: customer.edits })}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] sm:text-xs font-bold text-amber-700 hover:bg-amber-100"
                      >
                        🕘 {t("editing.history")}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Balance + back */}
              <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-end">
                <div className="rounded-xl sm:rounded-[1.5rem] border border-red-200 bg-red-50 px-4 sm:px-5 lg:px-6 py-2.5 sm:py-3 lg:py-4 text-center">
                  <p className="text-[10px] sm:text-xs font-bold text-red-500">{t("customerDetail.outstandingBalance")}</p>
                  <p className="mt-0.5 sm:mt-1 text-lg sm:text-2xl lg:text-4xl font-black text-red-700">
                    {fmt(totalDebt)}{" "}
                    <span className="text-sm sm:text-base lg:text-2xl">{t("customers.riyal")}</span>
                  </p>
                </div>
                <Link
                  href="/customers"
                  className="inline-flex items-center rounded-xl sm:rounded-2xl border border-slate-200 bg-white px-3 sm:px-5 py-2 sm:py-3 text-xs sm:text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  ← {t("customerDetail.backToCustomers")}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── ACTION BUTTONS ── */}
        <section className="mb-4 sm:mb-6 lg:mb-8 grid grid-cols-2 gap-3 sm:gap-4">
          <Link
            href={`/customers/${customer._id}/invoice`}
            className="flex items-center gap-2 sm:gap-3 rounded-xl sm:rounded-[1.75rem] border border-slate-200 bg-white p-3 sm:p-4 lg:p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-red-200 hover:shadow-xl group"
          >
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 lg:h-14 lg:w-14 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-red-50 text-xl sm:text-2xl lg:text-3xl group-hover:bg-red-100 transition">
              📄
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-base lg:text-lg font-bold text-slate-900 leading-tight">{t("customerDetail.issueInvoice")}</p>
              <p className="mt-0.5 text-[10px] sm:text-sm text-slate-500 hidden sm:block">{t("customerDetail.issueInvoiceDesc")}</p>
            </div>
            <span className="ms-auto text-slate-300 group-hover:text-red-400 transition text-sm hidden sm:block">←</span>
          </Link>

          <Link
            href={`/customers/${customer._id}/payment`}
            className="flex items-center gap-2 sm:gap-3 rounded-xl sm:rounded-[1.75rem] border border-slate-200 bg-white p-3 sm:p-4 lg:p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl group"
          >
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 lg:h-14 lg:w-14 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-emerald-50 text-xl sm:text-2xl lg:text-3xl group-hover:bg-emerald-100 transition">
              💰
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-base lg:text-lg font-bold text-slate-900 leading-tight">{t("customerDetail.recordPayment")}</p>
              <p className="mt-0.5 text-[10px] sm:text-sm text-slate-500 hidden sm:block">{t("customerDetail.recordPaymentDesc")}</p>
            </div>
            <span className="ms-auto text-slate-300 group-hover:text-emerald-400 transition text-sm hidden sm:block">←</span>
          </Link>
        </section>

        <Link
          href={`/customers/${customer._id}/statement`}
          className="mb-4 sm:mb-6 flex items-center justify-center gap-2 rounded-xl sm:rounded-2xl bg-slate-900 px-4 py-3.5 text-sm sm:text-base font-bold text-white hover:bg-black"
        >
          📑 {locale === "ar" ? "كشف حساب العميل" : "Account statement"}
        </Link>

        {/* ── TRANSACTIONS ── */}
        <section className="overflow-hidden rounded-xl sm:rounded-2xl lg:rounded-[2rem] border border-slate-200 bg-white shadow-lg shadow-slate-200/70">

          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-3 sm:py-5">
            <div>
              <h2 className="text-sm sm:text-lg lg:text-xl font-bold text-slate-950">{t("customerDetail.transactionsLog")}</h2>
              <p className="mt-0.5 text-[10px] sm:text-sm text-slate-500">{t("customerDetail.transactionsCount", { count: fmt(transactions.length) })}</p>
            </div>
            {transactions.length > 0 && (
              <span className="rounded-full bg-slate-100 px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-bold text-slate-600">
                {t("customerDetail.paymentsInvoicesCount", { payments: fmt(paymentsCount), invoices: fmt(invoicesCount) })}
              </span>
            )}
          </div>

          {transactions.length > 0 ? (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="px-6 py-4 text-start text-xs font-black uppercase tracking-widest text-slate-400">{t("customerDetail.colDate")}</th>
                      <th className="px-6 py-4 text-start text-xs font-black uppercase tracking-widest text-slate-400">{t("customerDetail.colType")}</th>
                      <th className="px-6 py-4 text-start text-xs font-black uppercase tracking-widest text-slate-400">{t("customerDetail.colDescription")}</th>
                      <th className="px-6 py-4 text-end  text-xs font-black uppercase tracking-widest text-slate-400">{t("customerDetail.colAmount")}</th>
                      <th className="px-6 py-4 text-center text-xs font-black uppercase tracking-widest text-slate-400">{t("customerDetail.colAction")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {transactions.map((t2: any) => {
                      const isPay = t2.type === "سند" || t2.type === "دفعة";
                      return (
                        <tr key={t2._id} className="group transition hover:bg-slate-50/80">
                          <td className="px-6 py-4 text-sm font-semibold text-slate-500">
                            {new Date(t2.date).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US")}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-black ${isPay ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                              {isPay ? t("customerDetail.typeReceipt") : t("customerDetail.typeInvoice")}
                            </span>
                          </td>
                          <td className="max-w-xs px-6 py-4 text-sm text-slate-600">
                            <span className="line-clamp-1">{t2.description || "—"}</span>
                          </td>
                          <td className={`px-6 py-4 text-end text-lg font-black ${isPay ? "text-emerald-600" : "text-red-600"}`}>
                            {isPay ? "−" : "+"}{fmt(t2.amount || 0)} {t("customers.riyal")}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                            {renderEditBtns(t2, isPay)}
                            <Link
                              href={isPay ? `/payments/${t2._id}` : `/invoices/${t2._id}`}
                              className={`shrink-0 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl border text-sm transition hover:-translate-y-0.5 hover:shadow-sm ${
                                isPay
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                  : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                              }`}
                            >
                              🧾
                            </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="divide-y divide-slate-100 md:hidden">
                {transactions.map((t2: any) => {
                  const isPay = t2.type === "سند" || t2.type === "دفعة";
                  return (
                    <div key={t2._id} className="flex items-center gap-3 px-4 py-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${isPay ? "bg-emerald-100" : "bg-red-100"}`}>
                        {isPay ? "💰" : "📄"}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${isPay ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                            {isPay ? t("customerDetail.typeReceipt") : t("customerDetail.typeInvoice")}
                          </span>
                          {t2.description && (
                            <span className="text-[10px] text-slate-500 truncate max-w-[120px]">{t2.description}</span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {new Date(t2.date).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US")}
                        </p>
                      </div>

                      <div className="text-end shrink-0 flex flex-col items-end gap-1">
                        <p className={`text-sm font-black ${isPay ? "text-emerald-600" : "text-red-600"}`}>
                          {isPay ? "−" : "+"}{fmt(t2.amount || 0)} {t("customers.riyal")}
                        </p>
                        <div className="flex items-center gap-1.5">
                        {renderEditBtns(t2, isPay)}
                        <Link
                          href={isPay ? `/payments/${t2._id}` : `/invoices/${t2._id}`}
                          className={`shrink-0 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl border text-sm transition hover:-translate-y-0.5 hover:shadow-sm ${
                            isPay
                              ? "border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                              : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          }`}
                        >
                          🧾
                        </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="px-4 sm:px-6 py-12 sm:py-16 lg:py-20 text-center">
              <div className="mb-3 sm:mb-4 text-4xl sm:text-5xl">📭</div>
              <p className="text-sm sm:text-lg font-bold text-slate-700">{t("customerDetail.noTransactionsTitle")}</p>
              <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-slate-500">{t("customerDetail.noTransactionsDesc")}</p>
            </div>
          )}
        </section>

      </div>
      {(() => {
        const cfg = editConfig();
        return cfg ? (
          <EditRecordModal
            title={cfg.title}
            fields={cfg.fields}
            initial={cfg.initial}
            onClose={() => setEditTarget(null)}
            onSave={(values) => saveEdit(cfg.url, values)}
          />
        ) : null;
      })()}
      {historyTarget && (
        <EditHistoryModal
          title={historyTarget.title}
          edits={historyTarget.edits}
          labels={labels}
          onClose={() => setHistoryTarget(null)}
        />
      )}
    </main>
  );
}

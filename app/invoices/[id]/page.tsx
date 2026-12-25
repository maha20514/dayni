/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";
import { useTranslation, formatNumber } from "@/lib/i18n/LanguageContext";
import DocSheet from "@/app/components/DocSheet";
import { saveBlob } from "@/lib/saveFile";
import { isNativeApp } from "@/lib/nativeAuth";
import { shownItems } from "@/lib/invoiceItems";

export default function InvoicePrintPage() {
  const params    = useParams();
  const invoiceId = params.id as string;
  const { data: session } = useSession();
  const { t, dir, locale } = useTranslation();

  const [invoice,  setInvoice]  = useState<any>(null);
  const [customer, setCustomer] = useState<any>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const [downloading, setDownloading] = useState(false);

  const shopName = (session?.user as any)?.shopName || session?.user?.name || t("common.appName");
  const fmt = (v: number) => formatNumber(v, locale);

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const res = await fetch(`/api/invoices/${invoiceId}`);
        if (!res.ok) throw new Error("not found");
        const data = await res.json();
        setInvoice(data);
        setCustomer(data.customerId);
      } catch {
        setError(t("print.notFoundInvoice"));
      } finally {
        setLoading(false);
      }
    };
    fetchInvoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId]);

  if (loading) {
    return (
      <main dir={dir} className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white px-6 py-5 sm:px-8 sm:py-6 text-center shadow-xl">
          <div className="mx-auto mb-3 sm:mb-4 h-10 w-10 sm:h-12 sm:w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="text-sm sm:text-base font-bold text-slate-700">{t("print.loadingInvoice")}</p>
        </div>
      </main>
    );
  }

  if (error || !invoice) {
    return (
      <main dir={dir} className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-center">
          <div className="mb-4 text-4xl sm:text-5xl">😔</div>
          <h2 className="text-xl sm:text-2xl font-bold text-red-600">{t("print.notFoundInvoice")}</h2>
          <Link href="/customers" className="mt-5 inline-flex rounded-xl sm:rounded-2xl bg-blue-600 px-5 sm:px-6 py-2.5 sm:py-3 text-sm font-bold text-white hover:bg-blue-700">
            {t("print.backToCustomersLink")}
          </Link>
        </div>
      </main>
    );
  }

  const invoiceDate = invoice.date ? new Date(invoice.date) : new Date();
  const dueDate = invoice.dueDate ? new Date(invoice.dueDate) : null;

  const handleDownloadPDF = async () => {
    const card = document.getElementById("invoice-card");
    if (!card) return;
    setDownloading(true);

    try {
      const { toPng } = await import("html-to-image");
      const { jsPDF } = await import("jspdf");

      const dataUrl = await toPng(card, {
        pixelRatio: 2,
        backgroundColor: "#ffffff",
      });

      const img = new window.Image();
      img.src = dataUrl;
      await new Promise(res => { img.onload = res; });

      const mm = (px: number) => (px * 25.4) / 96;
      const imgW = mm(img.width / 2);
      const imgH = mm(img.height / 2);

      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [imgW, imgH] });
      pdf.addImage(dataUrl, "PNG", 0, 0, imgW, imgH);

      const fileName = `invoice-${invoice._id?.slice(-6)}.pdf`;
      await saveBlob(pdf.output("blob"), fileName);

      const blob = pdf.output("blob");
      if (!isNativeApp() && navigator.canShare?.({ files: [new File([blob], fileName, { type: "application/pdf" })] })) {
        await navigator.share({ title: t("print.invoiceNumber"), files: [new File([blob], fileName, { type: "application/pdf" })] });
      }
    } catch (err) {
      console.error("PDF error:", err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div dir={dir} className="min-h-screen bg-slate-100 py-6 sm:py-10 print:bg-white print:py-0">

      {/* Action bar */}
      <div className="mx-auto mb-5 sm:mb-6 flex max-w-xl items-center justify-between px-3 sm:px-6 print:hidden gap-2 sm:gap-0">
        <Link
          href={`/customers/${customer?._id}`}
          className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl border border-slate-200 bg-white px-3 sm:px-5 py-2 sm:py-3 text-xs sm:text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          ← {t("print.backToCustomer")}
        </Link>
        <button
          onClick={handleDownloadPDF}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-blue-500/30 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:opacity-60 active:scale-95"
        >
          {downloading
            ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            : "📥"
          }
          {downloading ? t("print.downloading") : t("print.downloadPdf")}
        </button>
      </div>

      <DocSheet
        dir={dir}
        shop={shopName}
        currency={t("print.sar")}
        id="invoice-card" tone="blue"
        title={t("print.saleInvoiceSubtitle")}
        numberLabel={t("print.invoiceNumber")} number={invoice._id?.slice(-6).toUpperCase()}
        date={new Date(invoiceDate).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US", { year: "numeric", month: "long", day: "numeric" })}
        info={[[t("print.customer"), customer?.name], [t("print.phone"), customer?.phone]]}
        head={[t("print.description"), t("print.quantity"), t("print.amount")]}
        rows={shownItems(invoice).map((it) => [it.name || "—", fmt(it.qty), fmt(Math.round(it.qty * it.price * 100) / 100)])}
        totalLabel={t("print.totalDue")} total={fmt(Number(invoice.amount))}
        signatures={[t("print.sellerSignature"), t("print.buyerSignature")]} footer={t("print.footerInvoiceNote")}
      />
    </div>
  );
}

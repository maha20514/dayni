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

export default function PurchaseDebtsPage() {
  const params         = useParams();
  const purchasedebtId = params.id as string;
  const { data: session } = useSession();
  const { t, dir, locale } = useTranslation();

  const [purchasedebt, setPurchaseDebt] = useState<any>(null);
  const [supplier,     setSupplier]     = useState<any>(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState("");
  const [downloading,  setDownloading]  = useState(false);

  const shopName = (session?.user as any)?.shopName || session?.user?.name || t("common.appName");
  const fmt = (v: number) => formatNumber(v, locale);
  const fmtDate = (d: Date) => d.toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US", { year: "numeric", month: "long", day: "numeric" });

  useEffect(() => {
    const fetchPurchaseDebt = async () => {
      try {
        const res = await fetch(`/api/purchase-debts/${purchasedebtId}`);
        if (!res.ok) throw new Error("not found");
        const data = await res.json();
        setPurchaseDebt(data);
        setSupplier(data.supplierId);
      } catch {
        setError(t("print.notFoundInvoice"));
      } finally {
        setLoading(false);
      }
    };
    fetchPurchaseDebt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchasedebtId]);

  const handleDownloadPDF = async () => {
    const invoice = document.getElementById("invoice-card");
    if (!invoice) return;
    setDownloading(true);
    try {
      const { toPng }  = await import("html-to-image");
      const { jsPDF }  = await import("jspdf");

      const dataUrl = await toPng(invoice, {
        pixelRatio:      3,
        quality:         1,
        backgroundColor: "#ffffff",
        skipFonts:       false,
      });

      const img = new window.Image();
      img.src   = dataUrl;
      await new Promise(res => { img.onload = res; });

      const mm   = (px: number) => (px * 25.4) / 96;
      const imgW = mm(img.width  / 3);
      const imgH = mm(img.height / 3);

      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [imgW, imgH], compress: true });
      pdf.addImage(dataUrl, "PNG", 0, 0, imgW, imgH, "", "FAST");

      const fileName = `purchase-invoice-${purchasedebt._id?.slice(-6)}.pdf`;
      await saveBlob(pdf.output("blob"), fileName);

      const blob = pdf.output("blob");
      if (!isNativeApp() && navigator.canShare?.({ files: [new File([blob], fileName, { type: "application/pdf" })] })) {
        await navigator.share({ title: t("print.purchaseInvoiceSubtitle"), files: [new File([blob], fileName, { type: "application/pdf" })] });
      }
    } catch (err) {
      console.error("PDF error:", err);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <main dir={dir} className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 text-center shadow-xl">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="text-sm font-bold text-slate-700">{t("print.loadingInvoice")}</p>
        </div>
      </main>
    );
  }

  if (error || !purchasedebt) {
    return (
      <main dir={dir} className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-center">
          <div className="mb-4 text-5xl">😔</div>
          <h2 className="text-xl font-bold text-red-600">{t("print.notFoundInvoice")}</h2>
          <Link href="/suppliers" className="mt-5 inline-flex rounded-2xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700">
            {t("print.backToSuppliersLink")}
          </Link>
        </div>
      </main>
    );
  }

  const invoiceDate = purchasedebt.date    ? new Date(purchasedebt.date)    : new Date();
  const dueDate     = purchasedebt.dueDate ? new Date(purchasedebt.dueDate) : null;
  const invoiceNum  = purchasedebt._id?.slice(-6).toUpperCase();
  const amount      = fmt(Number(purchasedebt.amount));

  return (
    <div dir={dir} className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-200 py-6 sm:py-10 print:bg-white print:py-0">

      {/* ── Action bar ── */}
      <div className="mx-auto mb-5 flex max-w-xl items-center justify-between px-4 sm:px-6 print:hidden">
        <Link
          href={`/suppliers/${supplier?._id}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          ← {t("print.back")}
        </Link>

        <button
          onClick={handleDownloadPDF}
          disabled={downloading}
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
        title={t("print.purchaseInvoiceSubtitle")}
        numberLabel={t("print.invoiceNumber")} number={invoiceNum}
        date={fmtDate(invoiceDate)}
        info={[[t("print.supplier"), supplier?.name], [t("print.phone"), supplier?.phone], [t("print.dueDate"), dueDate ? fmtDate(dueDate) : ""]]}
        head={[t("print.description"), t("print.amount")]}
        rows={[[purchasedebt.description || "—", amount]]}
        totalLabel={t("print.totalDue")} total={amount}
        signatures={[t("print.recipientSignature"), t("print.supplierSignature")]} footer={t("print.footerInvoiceNote")}
      />
    </div>
  );
}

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

export default function PurchasePaymentPrintPage() {
  const params = useParams();
  const purchasepaymentId = params.id as string;
  const { data: session } = useSession();
  const { t, dir, locale } = useTranslation();

  const [purchasePayment, setpurchasePayment] = useState<any>(null);
  const [supplier, setSupplier] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const shopName = (session?.user as any)?.shopName || session?.user?.name || t("common.appName");
  const fmt = (v: number) => formatNumber(v, locale);

  useEffect(() => {
    const fetchPurchasePayment = async () => {
      try {
        const res = await fetch(`/api/purchase-payments/${purchasepaymentId}`);
        if (res.ok) {
          const data = await res.json();
          setpurchasePayment(data);
          setSupplier(data.supplier);
        }
      } catch (err) { console.error(err); } finally { setLoading(false); }
    };
    fetchPurchasePayment();
  }, [purchasepaymentId]);

  if (loading) {
    return (
      <main dir={dir} className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 text-center shadow-xl">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />
          <p className="text-sm font-bold text-slate-700">{t("print.loadingReceipt")}</p>
        </div>
      </main>
    );
  }

  const handleDownloadPDF = async () => {
    const payment = document.getElementById("payment-card");
    if (!payment) return;
    setDownloading(true);
    try {
      const { toPng } = await import("html-to-image");
      const { jsPDF } = await import("jspdf");

      const dataUrl = await toPng(payment, {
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

      const fileName = `purchase-payment-${purchasePayment._id?.slice(-6)}.pdf`;
      await saveBlob(pdf.output("blob"), fileName);

      const blob = pdf.output("blob");
      if (!isNativeApp() && navigator.canShare?.({ files: [new File([blob], fileName, { type: "application/pdf" })] })) {
        await navigator.share({ title: t("print.payerSignature2"), files: [new File([blob], fileName, { type: "application/pdf" })] });
      }

    } catch (err) {
      console.error("PDF error:", err);
    } finally {
      setDownloading(false);
    }
  };

  if (!purchasePayment) {
    return (
      <main dir={dir} className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-center">
          <div className="mb-4 text-5xl">😔</div>
          <h2 className="text-xl font-bold text-red-600">{t("print.notFoundReceipt")}</h2>
          <Link href="/suppliers" className="mt-5 inline-flex rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700">
            {t("print.backToSuppliersLink")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div dir={dir} className="min-h-screen bg-slate-100 py-6 sm:py-10 print:bg-white print:py-0">

      {/* Action bar */}
      <div className="mx-auto mb-5 sm:mb-7 flex max-w-xl items-center justify-between px-4 sm:px-6 print:hidden">
        <Link
          href={`/suppliers/${supplier?._id}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          ← {t("print.back")}
        </Link>
        <button
          onClick={handleDownloadPDF}
          className="inline-flex items-center gap-2 sm:gap-2 rounded-xl sm:rounded-2xl bg-emerald-600 px-4 sm:px-5 py-2 sm:py-2-5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:bg-emerald-700"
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
        id="payment-card" tone="green"
        title={t("print.receiptPaySubtitle")}
        numberLabel={t("print.receiptNumber")} number={purchasePayment._id?.slice(-6).toUpperCase()}
        date={new Date(purchasePayment.date).toLocaleDateString(locale === "ar" ? "ar-SA" : "en-US", { year: "numeric", month: "long", day: "numeric" })}
        info={[[t("print.supplier"), supplier?.name], [t("print.phone"), supplier?.phone]]}
        totalLabel={t("print.amountPaid")} total={fmt(Number(purchasePayment.amount))}
        notes={[t("print.notes"), purchasePayment.notes]}
        signatures={[t("print.payerSignature2"), t("print.supplierSignature")]} footer={t("print.footerPurchasePaymentNote")}
      />
    </div>
  );
}

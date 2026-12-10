"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/lib/i18n/LanguageContext";

type Plan = "free" | "basic" | "pro";
type Item = { href: string; icon: string; label: string; pro?: boolean; badge?: number };

type Props = {
  open: boolean;
  onClose: () => void;
  shopName: string;
  plan: Plan;
  isMember: boolean;
  unread: number;
  onLogout: () => void;
};

/**
 * Side drawer (slides in from the START edge: right in Arabic, left in English).
 * Rendered in a portal because the sticky header uses backdrop-filter, which would
 * otherwise trap `position: fixed` children inside the header box.
 */
export default function MobileDrawer({ open, onClose, shopName, plan, isMember, unread, onLogout }: Props) {
  const { t, dir, locale } = useTranslation();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  if (!mounted) return null;

  const isPro = plan === "pro";
  const items: Item[] = [
    { href: "/dashboard", icon: "🏠", label: t("nav.home") },
    { href: "/customers", icon: "👥", label: t("nav.customers") },
    { href: "/suppliers", icon: "🏭", label: t("nav.suppliers") },
    { href: "/reports", icon: "📊", label: t("nav.reports") },
    ...(!isMember
      ? [
          { href: "/notifications", icon: "🔔", label: t("nav.notifications"), pro: true, badge: unread },
          { href: "/notifications/reminders", icon: "⏰", label: t("nav.reminders"), pro: true },
          { href: "/team", icon: "🧑‍💼", label: t("nav.team"), pro: true },
        ]
      : []),
    { href: "/pricing", icon: "✨", label: t("nav.plans") },
    { href: "/support", icon: "💬", label: t("footer.support") },
  ];

  const isActive = (href: string) => {
    if (href === "/notifications") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };
  const num = (n: number) => n.toLocaleString(locale === "ar" ? "ar-SA" : "en-US", { minimumIntegerDigits: 2 });
  const planText = plan === "pro" ? t("nav.planPro") : plan === "basic" ? t("nav.planBasic") : t("nav.planFree");

  return createPortal(
    <div className={`fixed inset-0 z-[80] lg:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      {/* overlay */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
      />

      {/* panel */}
      <aside
        role="dialog"
        aria-modal="true"
        dir={dir}
        className={`absolute inset-y-0 start-0 flex w-[88%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${
          open ? "translate-x-0" : "-translate-x-full rtl:translate-x-full"
        }`}
        style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {/* header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Image src="/icon.png" alt={t("common.appName")} width={48} height={48} className="h-11 w-auto object-contain" />
            <div className="min-w-0">
              <p className="truncate text-base font-black leading-none text-slate-950">{shopName}</p>
              <p className="mt-1 text-[11px] font-semibold text-slate-500">{t("common.tagline")}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t("common.cancel")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl font-black text-slate-700 transition active:scale-90"
          >
            ×
          </button>
        </div>

        {/* menu */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
          <div className="mb-3 flex items-center justify-between px-2 text-[11px] font-bold text-slate-400">
            <span>{t("nav.menu")}</span>
            <span className="tabular-nums" dir="ltr">01 — {num(items.length)}</span>
          </div>

          <ul className="space-y-1.5">
            {items.map((it, i) => {
              const locked = it.pro && !isPro;
              const active = !locked && isActive(it.href);
              return (
                <li
                  key={it.href}
                  className={`transition-all duration-500 ${open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
                  style={{ transitionDelay: open ? `${120 + i * 45}ms` : "0ms" }}
                >
                  <Link
                    href={locked ? "/pricing" : it.href}
                    onClick={onClose}
                    className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-all active:scale-[0.98] ${
                      active ? "bg-slate-900 text-white shadow-lg shadow-slate-900/20" : "text-slate-700 hover:bg-slate-50"
                    } ${locked ? "opacity-60" : ""}`}
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg transition-colors ${active ? "bg-white/15" : "bg-slate-100 group-hover:bg-blue-50"}`}>
                      {it.icon}
                    </span>
                    <span className="flex-1 text-sm font-bold">{it.label}</span>
                    {!!it.badge && it.badge > 0 && !locked && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">
                        {it.badge > 9 ? "9+" : it.badge}
                      </span>
                    )}
                    {locked && <span className="text-sm">🔒</span>}
                    <span className={`text-[11px] font-black tabular-nums ${active ? "text-blue-300" : "text-slate-300"}`}>{num(i + 1)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* footer card + logout */}
        <div className="space-y-3 border-t border-slate-100 p-4">
          <Link
            href="/pricing"
            onClick={onClose}
            className="relative block overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-5 text-white shadow-xl shadow-blue-500/20"
          >
            <span className="pointer-events-none absolute -end-10 -top-10 h-32 w-32 rounded-full bg-white/10" />
            <span className="pointer-events-none absolute -end-4 -top-4 h-20 w-20 rounded-full border border-white/20" />
            <p className="relative text-sm font-black">{t("owner.currentPlanTitle", { plan: planText })}</p>
            <p className="relative mt-1.5 text-xs leading-relaxed text-blue-100">{t("owner.currentPlanDesc")}</p>
            <p className="relative mt-3 text-xs font-black text-white">{t("owner.viewPlans")} ←</p>
          </Link>

          <button
            onClick={() => { onClose(); onLogout(); }}
            className="w-full rounded-2xl bg-red-50 py-3 text-sm font-black text-red-600 transition active:scale-[0.98]"
          >
            {t("nav.logout")} ↩︎
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
}
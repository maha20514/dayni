"use client";
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "@/lib/i18n/LanguageContext";

type TabProps = {
  href?: string;
  icon: string;
  label: string;
  active?: boolean;
  badge?: number;
  onClick?: () => void;
};

function Tab({ href, icon, label, active, badge, onClick }: TabProps) {
  const inner = (
    <>
      <span
        className={`absolute top-0 h-[3px] rounded-full bg-blue-600 transition-all duration-300 ${active ? "w-8 opacity-100" : "w-0 opacity-0"}`}
      />
      <span className={`relative text-[22px] leading-none transition-all duration-300 ${active ? "-translate-y-0.5 scale-110" : "opacity-60 grayscale"}`}>
        {icon}
        {!!badge && badge > 0 && (
          <span className="absolute -end-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white ring-2 ring-white">
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </span>
      <span className={`mt-1 max-w-full truncate text-[10px] font-bold transition-colors ${active ? "text-blue-700" : "text-slate-500"}`}>{label}</span>
    </>
  );
  const cls = "relative flex flex-col items-center justify-center pb-1 pt-2.5 transition active:scale-90";
  return href ? (
    <Link href={href} className={cls}>{inner}</Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>{inner}</button>
  );
}

/**
 * Mobile/tablet bottom tab bar with a raised centre "create" button.
 * `onMore` opens the side drawer.
 */
export default function BottomNav({ onMore, unread = 0 }: { onMore: () => void; unread?: number }) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { t } = useTranslation();
  const [sheet, setSheet] = useState(false);

  const visible =
    status === "authenticated" && !!session?.user?.id && !["/login", "/register"].includes(pathname);

  useEffect(() => { setSheet(false); }, [pathname]);

  // lets globals.css reserve space at the bottom of the page
  useEffect(() => {
    document.documentElement.classList.toggle("has-bottom-nav", visible);
    return () => document.documentElement.classList.remove("has-bottom-nav");
  }, [visible]);

  if (!visible) return null;

  const isMember = (session?.user as any)?.isMember;
  const memberRole = (session?.user as any)?.memberRole;
  const canAdd = !isMember || memberRole === "admin";

  const on = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const actions = [
    { href: "/invoices/new", icon: "🧾", label: t("customerDetail.issueInvoice"), tone: "bg-red-50 text-red-700" },
    { href: "/customers/new", icon: "👤", label: t("customers.addButton"), tone: "bg-blue-50 text-blue-700" },
    { href: "/suppliers", icon: "🏭", label: t("suppliers.addButton"), tone: "bg-amber-50 text-amber-700" },
  ];

  return (
    <>
      {/* quick-create sheet */}
      <div className={`fixed inset-0 z-[39] lg:hidden print:hidden ${sheet ? "" : "pointer-events-none"}`}>
        <div
          onClick={() => setSheet(false)}
          className={`absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] transition-opacity duration-300 ${sheet ? "opacity-100" : "opacity-0"}`}
        />
        <div className="absolute inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] space-y-2">
          {actions.map((a, i) => (
            <Link
              key={a.href}
              href={a.href}
              className={`flex items-center gap-3 rounded-2xl bg-white p-4 shadow-xl transition-all duration-300 active:scale-[0.98] ${
                sheet ? "translate-y-0 scale-100 opacity-100" : "translate-y-6 scale-95 opacity-0"
              }`}
              style={{ transitionDelay: sheet ? `${i * 60}ms` : "0ms" }}
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${a.tone}`}>{a.icon}</span>
              <span className="flex-1 text-sm font-black text-slate-900">{a.label}</span>
              <span className="text-slate-300">←</span>
            </Link>
          ))}
        </div>
      </div>

      {/* tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/90 backdrop-blur-xl lg:hidden print:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-end px-1">
          <Tab href="/dashboard" icon="🏠" label={t("nav.home")} active={on("/dashboard")} />
          <Tab href="/customers" icon="👥" label={t("nav.customers")} active={on("/customers")} />

          {canAdd ? (
            <div className="relative flex flex-col items-center pb-1">
              <button
                type="button"
                onClick={() => setSheet((s) => !s)}
                aria-label={t("nav.create")}
                aria-expanded={sheet}
                className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xl shadow-blue-500/40 ring-4 ring-white transition-transform duration-300 active:scale-90"
              >
                <span className={`text-3xl font-light leading-none transition-transform duration-300 ${sheet ? "rotate-45" : ""}`}>+</span>
              </button>
              <span className="mt-1 text-[10px] font-black text-blue-700">{t("nav.create")}</span>
            </div>
          ) : (
            <Tab href="/reports" icon="📊" label={t("nav.reports")} active={on("/reports")} />
          )}

          <Tab href="/suppliers" icon="🏭" label={t("nav.suppliers")} active={on("/suppliers")} />
          <Tab icon="☰" label={t("nav.more")} badge={unread} onClick={onMore} />
        </div>
      </nav>
    </>
  );
}
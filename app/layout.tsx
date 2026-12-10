import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Providers from "./providers";
import { Toaster } from "sonner";
import NativeBridge from "./components/NativeBridge";
import ScrollProgress from "./components/ui/Scrollprogress";


export const metadata: Metadata = {
  title: "Dayni | دَيني — Debt Management",
  description: "Manage customers, invoices, and payments — إدارة العملاء والفواتير والمدفوعات",
  verification: {
    google: "05qEdS1wg3nsHrVNvblj7F6I_BqApzxwk6zgmMyWd0A",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  keywords: [
    "dayni",
    "ديني",
    "نظام إدارة الديون",
    "Debt Management App",
    "Track Debts",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets safe-area insets work on notched phones
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // NOTE: lang/dir start as "ar"/"rtl" for the first paint (matches the
  // app's historical default) and are then synced client-side by
  // <LanguageProvider> to the user's stored/browser preference.
  // suppressHydrationWarning avoids a false-positive warning for that
  // intentional, one-time client-side correction.
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        {/* Mark the document early when running inside the native app shell. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var c=window.Capacitor;if(c&&c.isNativePlatform&&c.isNativePlatform())document.documentElement.classList.add("native-app")}catch(e){}`,
          }}
        />
      </head>
      <body className="bg-slate-50 min-h-screen flex flex-col" suppressHydrationWarning>
        <Providers>
          <NativeBridge />
          <ScrollProgress />
          <Navbar />

          <main className="flex-1 container mx-auto py-8 px-6">
            {children}
            <Toaster richColors position="top-center" />
          </main>

          <Footer />
        </Providers>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Delete your Dayni account | حذف حساب دَيني",
  description: "How to delete your Dayni (دَيني) account and what happens to your data.",
};

const SUPPORT = "support@dayni.app";

function Block({ lang, children }: { lang: "ar" | "en"; children: React.ReactNode }) {
  return (
    <section
      dir={lang === "ar" ? "rtl" : "ltr"}
      lang={lang}
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm"
    >
      {children}
    </section>
  );
}

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:py-16 text-slate-900">
      <div className="mx-auto max-w-3xl space-y-6">
        <Block lang="ar">
          <h1 className="text-2xl sm:text-3xl font-black">حذف حساب دَيني</h1>
          <p className="mt-3 text-slate-600 leading-relaxed">
            يمكنك حذف حسابك في دَيني (Dayni) وجميع بياناتك في أي وقت.
          </p>

          <h2 className="mt-6 text-lg font-black">الطريقة الأولى: من التطبيق أو الموقع</h2>
          <ol className="mt-2 list-decimal ps-6 space-y-1 text-slate-700 leading-relaxed">
            <li>سجّل الدخول إلى حسابك في تطبيق دَيني أو على <span dir="ltr">dayni.app</span>.</li>
            <li>افتح <b>الإعدادات</b> ثم <b>حذف الحساب</b>.</li>
            <li>أكّد الحذف بإدخال كلمة المرور (أو بريدك الإلكتروني إذا سجّلت بحساب قوقل).</li>
          </ol>
          <p className="mt-2 text-slate-600">
            يتم الحذف فورًا وبشكل نهائي، ولا يمكن التراجع عنه.
          </p>

          <h2 className="mt-6 text-lg font-black">الطريقة الثانية: بالتواصل معنا</h2>
          <p className="mt-2 text-slate-700 leading-relaxed">
            إذا لم تتمكن من تسجيل الدخول، أرسل رسالة من بريدك المسجّل في الحساب إلى{" "}
            <a className="font-bold text-blue-700 underline" href={`mailto:${SUPPORT}?subject=Delete%20my%20Dayni%20account`} dir="ltr">
              {SUPPORT}
            </a>{" "}
            بعنوان «حذف حسابي»، وسنحذف حسابك وبياناتك بعد التحقق من هويتك.
          </p>

          <h2 className="mt-6 text-lg font-black">ما الذي يُحذف؟</h2>
          <ul className="mt-2 list-disc ps-6 space-y-1 text-slate-700 leading-relaxed">
            <li>بيانات الحساب: الاسم، البريد الإلكتروني، اسم المتجر، كلمة المرور المشفّرة.</li>
            <li>العملاء والفواتير والمدفوعات.</li>
            <li>الموردون والمشتريات الآجلة ومدفوعاتهم.</li>
            <li>الإشعارات وأعضاء الفريق ورموز التحقق وأي رموز جلسات للأجهزة.</li>
          </ul>

          <h2 className="mt-6 text-lg font-black">ما الذي قد يبقى؟</h2>
          <p className="mt-2 text-slate-700 leading-relaxed">
            لا نحتفظ ببياناتك في تطبيقنا بعد الحذف، إلا ما يلزمنا الاحتفاظ به بموجب القانون. سجلات الدفع
            للاشتراكات المدفوعة تحتفظ بها جهة معالجة الدفع وفق سياستها. عند حذف حسابك يُلغى اشتراكك المدفوع تلقائيًا
            (ولا يُسترد ما دُفع سابقًا).
          </p>
        </Block>

        <Block lang="en">
          <h1 className="text-2xl sm:text-3xl font-black">Delete your Dayni account</h1>
          <p className="mt-3 text-slate-600 leading-relaxed">
            You can delete your Dayni (دَيني) account and all of your data at any time.
          </p>

          <h2 className="mt-6 text-lg font-black">Option 1: In the app or on the website</h2>
          <ol className="mt-2 list-decimal ps-6 space-y-1 text-slate-700 leading-relaxed">
            <li>Sign in to your account in the Dayni app or at dayni.app.</li>
            <li>Open <b>Settings</b>, then <b>Delete account</b>.</li>
            <li>Confirm with your password (or your email address if you signed up with Google).</li>
          </ol>
          <p className="mt-2 text-slate-600">
            Deletion is immediate and permanent. It cannot be undone.
          </p>

          <h2 className="mt-6 text-lg font-black">Option 2: Contact us</h2>
          <p className="mt-2 text-slate-700 leading-relaxed">
            If you can&apos;t sign in, email us from the address registered on the account at{" "}
            <a className="font-bold text-blue-700 underline" href={`mailto:${SUPPORT}?subject=Delete%20my%20Dayni%20account`}>
              {SUPPORT}
            </a>{" "}
            with the subject &ldquo;Delete my account&rdquo;. We will delete your account and data after verifying
            your identity.
          </p>

          <h2 className="mt-6 text-lg font-black">What is deleted</h2>
          <ul className="mt-2 list-disc ps-6 space-y-1 text-slate-700 leading-relaxed">
            <li>Account data: name, email address, shop name, hashed password.</li>
            <li>Customers, invoices and payments.</li>
            <li>Suppliers, credit purchases and their payments.</li>
            <li>Notifications, team members, verification codes and device tokens.</li>
          </ul>

          <h2 className="mt-6 text-lg font-black">What may be kept</h2>
          <p className="mt-2 text-slate-700 leading-relaxed">
            We do not keep your data in our app after deletion, except what we are legally required to keep.
            Payment records for paid subscriptions are held by the payment processor under its own policy.
            When you delete your account, any paid subscription is cancelled
            automatically (past payments are not refunded).
          </p>
        </Block>

        <p className="text-center text-sm text-slate-500">
          <Link href="/settings/privacy" className="underline">Privacy Policy / سياسة الخصوصية</Link>
        </p>
      </div>
    </main>
  );
}

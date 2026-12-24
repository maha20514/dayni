/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { Customer } from "@/models/Customer";
import { User } from "@/models/User";
import { createNotification } from "@/lib/createNotification";
import { sendWhatsApp, waParam, WHATSAPP_ENABLED } from "@/lib/whatsapp";
import { hasFeature } from "@/lib/permissions";
import { getToken } from "next-auth/jwt";
import { getApiOwner } from "@/lib/apiAuth";

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    const auth = await getApiOwner(req);
    if (!auth) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if (auth.isMember && auth.memberRole !== "admin") {
      return NextResponse.json({ error: "NO_PERMISSION" }, { status: 403 });
    }
    // Never trust a client-supplied userId — always the signed-in owner.
    const userId = auth.ownerId;

    const body = await req.json();

    const { customerId, amount } = body;

    if (!customerId || !amount || amount <= 0) {
      return NextResponse.json({ error: "MISSING_DATA" }, { status: 400 });
    }

    const customer = await Customer.findById(customerId);
    if (!customer || String(customer.userId) !== String(userId)) {
      return NextResponse.json({ error: "CUSTOMER_NOT_FOUND" }, { status: 404 });
    }

    const payment = await Payment.create({
      userId,
      customerId,
      amount: Number(amount),
      date: new Date(),
    });

    // ── Update customer balance ──
    await Customer.findByIdAndUpdate(
      customerId,
      { $inc: { totalDebt: -Number(amount) } },
      { new: true }
    );

    // ── In-app notification ──
    await createNotification({
      userId,
      customerId,
      title: "تم تسجيل دفعة",
      message: `تم استلام مبلغ ${amount} ريال`,
      type: "payment",
    });

    // ── WhatsApp notification — sent to the customer, always in Arabic ──
    const owner = await User.findById(userId).select("plan shopName");
    if (WHATSAPP_ENABLED && customer.phone && owner && hasFeature(owner.plan, "notifications")) {
      const receiptLink = `${process.env.NEXT_PUBLIC_SITE_URL}/payments/${payment._id}`;

      const waResult = await sendWhatsApp({
        to: customer.phone,
        kind: "payment",
        params: [
          waParam(customer.name),
          waParam(Number(amount).toLocaleString("en-US")),
          waParam(owner.shopName),
          receiptLink,
        ],
        message: `مرحباً ${customer.name} 👋
 
✅ تأكيد استلام دفعة
 
تم استلام مبلغ:
💰 ${Number(amount).toLocaleString("ar-SA")} ريال
 
🔗 سند الاستلام:
${receiptLink}
 
شكراً لسدادك 🙏
 
— فريق دَيني 💙`,
      });

      if (!waResult.success) {
        console.warn("⚠️ WhatsApp failed for payment", payment._id, "| Reason:", waResult.error);
      }
    }

    return NextResponse.json(payment, { status: 201 });
  } catch (error: any) {
    console.error("❌ Create Payment Error:", error.message);
    return NextResponse.json({ error: "GENERIC_ERROR" }, { status: 500 });
  }
}

// ── GET: return only the authenticated user's payments ──
export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

    if (!token?.email) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const user = await User.findOne({ email: token.email }).select("_id");
    if (!user) {
      return NextResponse.json({ error: "USER_NOT_FOUND" }, { status: 404 });
    }

    const payments = await Payment.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(payments, { status: 200 });
  } catch (error: any) {
    console.error("❌ Fetch Payments Error:", error.message);
    return NextResponse.json({ error: "FETCH_FAILED" }, { status: 500 });
  }
}

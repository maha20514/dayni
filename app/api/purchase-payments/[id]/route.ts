import { Supplier } from '@/models/Supplier';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { PurchasePayment } from "@/models/PurchasePayment";
import { getApiOwner } from "@/lib/apiAuth";
import { diffChanges } from "@/lib/editLog";

export async function GET(
  req: NextRequest,
   { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "Purchase Payment ID is required" }, { status: 400 });
    }

    const purchasePayment = await PurchasePayment.findById(id);

    if (!purchasePayment) {
      return NextResponse.json({ error: "السند غير موجود" }, { status: 404 });
    }

    const supplier = await Supplier.findById(purchasePayment.supplierId).select("name phone");

    return NextResponse.json({
      ...purchasePayment.toObject(),
      edits: undefined,
      userId: undefined,
      supplier: supplier || { name: "غير محدد", phone: "غير محدد" }
    });

  } catch (error: any) {
    console.error("Get Purchase Payment Error:", error);
    return NextResponse.json({ 
      error: "حدث خطأ أثناء جلب السند" 
    }, { status: 500 });
  }
}

// ── PATCH: edit purchase payment (every change is kept in its edit history) ──
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const auth = await getApiOwner(req);
    if (!auth) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if (auth.isMember && auth.memberRole !== "admin") {
      return NextResponse.json({ error: "NO_PERMISSION" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    const rec = await PurchasePayment.findOne({ _id: id, userId: auth.ownerId });
    if (!rec) {
      return NextResponse.json({ error: "PAYMENT_NOT_FOUND" }, { status: 404 });
    }

    const amount = body.amount === undefined ? Number(rec.amount) : Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "INVALID_AMOUNT" }, { status: 400 });
    }
    const notes = body.notes === undefined ? rec.notes : String(body.notes).trim();

    const changes = diffChanges(
      { amount: rec.amount, notes: rec.notes },
      { amount, notes }
    );
    if (changes.length === 0) {
      return NextResponse.json({ success: true, unchanged: true });
    }

    const next = Object.fromEntries(changes.map((c) => [c.field, c.to]));
    await PurchasePayment.updateOne(
      { _id: id },
      {
        $set: next,
        $push: { edits: { at: new Date(), by: auth.actor, changes } },
      }
    );

    // Keep the stored balance in step with the new amount.
    const delta = amount - Number(rec.amount);
    if (delta !== 0) {
      await Supplier.updateOne({ _id: rec.supplierId }, { $inc: { totalDebt: -delta } });
    }

    const updated = await PurchasePayment.findById(id).select("-edits").lean();
    return NextResponse.json({ success: true, record: updated });
  } catch (error: any) {
    console.error("PATCH purchase payment error:", error);
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 });
  }
}

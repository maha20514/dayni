import { PurchaseDebt } from '@/models/PurchaseDebt';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Supplier } from '@/models/Supplier';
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
      return NextResponse.json({ error: "Purchase Debt ID is required" }, { status: 400 });
    }

    const purchaseDebt = await PurchaseDebt.findById(id)
      .populate("supplierId", "name phone company");

    if (!purchaseDebt) {
      return NextResponse.json({ error: "الديون الشرائية غير موجودة" }, { status: 404 });
    }

    const supplier = await Supplier.findById(purchaseDebt.supplierId).select("name phone");

    return NextResponse.json({
      ...purchaseDebt.toObject(),
      edits: undefined,
      userId: undefined,
      supplier: supplier || { name: "غير محدد", phone: "غير محدد" }
    });

  } catch (error: any) {
    console.error("Get Purchase Debt Error:", error);
    return NextResponse.json({ 
      error: "حدث خطأ أثناء جلب الدين الشرائي" 
    }, { status: 500 });
  }
}

// ── PATCH: edit purchase debt (every change is kept in its edit history) ──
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

    const rec = await PurchaseDebt.findOne({ _id: id, userId: auth.ownerId });
    if (!rec) {
      return NextResponse.json({ error: "DEBT_NOT_FOUND" }, { status: 404 });
    }

    const amount = body.amount === undefined ? Number(rec.amount) : Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "INVALID_AMOUNT" }, { status: 400 });
    }
    const description = body.description === undefined ? rec.description : String(body.description).trim();
    let dueDate: Date | null = rec.dueDate ?? null;
    if (body.dueDate !== undefined) {
      dueDate = body.dueDate ? new Date(body.dueDate) : null;
      if (dueDate && Number.isNaN(dueDate.getTime())) {
        return NextResponse.json({ error: "MISSING_DATA" }, { status: 400 });
      }
    }

    const changes = diffChanges(
      { amount: rec.amount, description: rec.description, dueDate: rec.dueDate },
      { amount, description, dueDate }
    );
    if (changes.length === 0) {
      return NextResponse.json({ success: true, unchanged: true });
    }

    const next = Object.fromEntries(changes.map((c) => [c.field, c.to]));
    await PurchaseDebt.updateOne(
      { _id: id },
      {
        $set: next,
        $push: { edits: { at: new Date(), by: auth.actor, changes } },
      }
    );

    // Keep the stored balance in step with the new amount.
    const delta = amount - Number(rec.amount);
    if (delta !== 0) {
      await Supplier.updateOne({ _id: rec.supplierId }, { $inc: { totalDebt: delta } });
    }

    const updated = await PurchaseDebt.findById(id).select("-edits").lean();
    return NextResponse.json({ success: true, record: updated });
  } catch (error: any) {
    console.error("PATCH purchase debt error:", error);
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 });
  }
}

// app/api/suppliers/[id]/route.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Supplier } from "@/models/Supplier";
import { PurchaseDebt } from "@/models/PurchaseDebt";
import { getToken } from "next-auth/jwt";
import { PurchasePayment } from "@/models/PurchasePayment";

import { getApiOwner } from "@/lib/apiAuth";
import { diffChanges } from "@/lib/editLog";
async function getOwnerIdFromToken(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return token?.userId as string | null;
}

// ── GET — جيب المورد مع معاملاته ─────────────────────────────────────────────
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const userId = await getOwnerIdFromToken(req);
    if (!userId) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await params;

    const supplier = await Supplier.findOne({ _id: id, userId }).lean();
    if (!supplier) {
      return NextResponse.json({ error: "SUPPLIER_NOT_FOUND" }, { status: 404 });
    }

    const [debts, payments] = await Promise.all([
      PurchaseDebt.find({ supplierId: id, userId }).lean(),
      PurchasePayment.find({ supplierId: id, userId }).lean(),
    ]);

    const transactions = [
      ...debts.map((d: any)    => ({ ...d, type: "دين شراء" })),
      ...payments.map((p: any) => ({ ...p, type: "دفعة"     })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const totalDebt = debts.reduce((s: number, d: any) => s + Number(d.amount || 0), 0);
    const totalPaid = payments.reduce((s: number, p: any) => s + Number(p.amount || 0), 0);

    return NextResponse.json({
      ...supplier,
      totalDebt,
      totalPaid,
      remaining: totalDebt - totalPaid,
      transactions,
    });
  } catch (error: any) {
    console.error("GET /api/suppliers/[id] error:", error);
    return NextResponse.json({ error: "GENERIC_ERROR" }, { status: 500 });
  }
}

// ── DELETE — حذف المورد وكل بياناته ──────────────────────────────────────────
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const userId = await getOwnerIdFromToken(req);
    if (!userId) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await params;

    const supplier = await Supplier.findOne({ _id: id, userId });
    if (!supplier) {
      return NextResponse.json({ error: "SUPPLIER_NOT_FOUND" }, { status: 404 });
    }

    const auth = (await getApiOwner(req))!;
    if (auth.isMember && auth.memberRole !== "admin") {
      return NextResponse.json({ error: "NO_PERMISSION" }, { status: 403 });
    }

    await Promise.all([
      PurchaseDebt.deleteMany({ supplierId: id }),
      PurchasePayment.deleteMany({ supplierId: id }),
      Supplier.findByIdAndDelete(id),
    ]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE /api/suppliers/[id] error:", error);
    return NextResponse.json({ error: "DELETE_FAILED" }, { status: 500 });
  }
}

// ── PATCH: edit supplier details (every change is kept in its edit history) ──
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

    const rec = await Supplier.findOne({ _id: id, userId: auth.ownerId });
    if (!rec) {
      return NextResponse.json({ error: "SUPPLIER_NOT_FOUND" }, { status: 404 });
    }

    const name = body.name === undefined ? rec.name : String(body.name).trim();
    if (!name) {
      return NextResponse.json({ error: "SUPPLIER_NAME_REQUIRED" }, { status: 400 });
    }
    const phone = body.phone === undefined ? rec.phone : String(body.phone).trim();
    const company = body.company === undefined ? rec.company : String(body.company).trim();
    const notes = body.notes === undefined ? rec.notes : String(body.notes).trim();

    const changes = diffChanges(
      { name: rec.name, phone: rec.phone, company: rec.company, notes: rec.notes },
      { name, phone, company, notes }
    );
    if (changes.length === 0) {
      return NextResponse.json({ success: true, unchanged: true });
    }

    const next = Object.fromEntries(changes.map((c) => [c.field, c.to]));
    await Supplier.updateOne(
      { _id: id },
      {
        $set: next,
        $push: { edits: { at: new Date(), by: auth.actor, changes } },
      }
    );

    const updated = await Supplier.findById(id).select("-edits").lean();
    return NextResponse.json({ success: true, record: updated });
  } catch (error: any) {
    console.error("PATCH supplier error:", error);
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 });
  }
}

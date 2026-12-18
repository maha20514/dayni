/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Customer } from "@/models/Customer";
import { Invoice } from "@/models/Invoice";
import { Payment } from "@/models/Payment";
import { getApiOwner } from "@/lib/apiAuth";

import { diffChanges } from "@/lib/editLog";
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }   
) {
  try {
    await connectDB();

    const auth = await getApiOwner(req);
    if (!auth) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "CUSTOMER_ID_REQUIRED" }, { status: 400 });
    }

    const customer = await Customer.findOne({ _id: id, userId: auth.ownerId }).lean();
    if (!customer) {
      return NextResponse.json({ error: "CUSTOMER_NOT_FOUND" }, { status: 404 });
    }

    const invoices = await Invoice.find({ customerId: id }).lean();
    const payments = await Payment.find({ customerId: id }).lean();

    const transactions = [
      ...invoices.map((i: any) => ({ ...i, type: "فاتورة" })),
      ...payments.map((p: any) => ({ ...p, type: "سند" })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return NextResponse.json({ ...customer, transactions });
  } catch (error) {
    console.error("GET /customers/[id] error:", error);
    return NextResponse.json({ error: "GENERIC_ERROR" }, { status: 500 });
  }
}

export async function DELETE(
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

    if (!id) {
      return NextResponse.json({ error: "CUSTOMER_ID_REQUIRED" }, { status: 400 });
    }

    const customer = await Customer.findOne({ _id: id, userId: auth.ownerId });
    if (!customer) {
      return NextResponse.json({ error: "CUSTOMER_NOT_FOUND" }, { status: 404 });
    }

    await Invoice.deleteMany({ customerId: id });
    await Payment.deleteMany({ customerId: id });

    await Customer.findByIdAndDelete(id);

    return NextResponse.json({ success: true });

  } catch (error: any) {
    console.error("Delete Customer Error:", error);
    return NextResponse.json({ error: "DELETE_FAILED" }, { status: 500 });
  }
}

// ── PATCH: edit customer details (every change is kept in its edit history) ──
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

    const rec = await Customer.findOne({ _id: id, userId: auth.ownerId });
    if (!rec) {
      return NextResponse.json({ error: "CUSTOMER_NOT_FOUND" }, { status: 404 });
    }

    const name = body.name === undefined ? rec.name : String(body.name).trim();
    const phone = body.phone === undefined ? rec.phone : String(body.phone).trim();
    if (!name || !phone) {
      return NextResponse.json({ error: "MISSING_DATA" }, { status: 400 });
    }

    const changes = diffChanges(
      { name: rec.name, phone: rec.phone },
      { name, phone }
    );
    if (changes.length === 0) {
      return NextResponse.json({ success: true, unchanged: true });
    }

    const next = Object.fromEntries(changes.map((c) => [c.field, c.to]));
    await Customer.updateOne(
      { _id: id },
      {
        $set: next,
        $push: { edits: { at: new Date(), by: auth.actor, changes } },
      }
    );

    const updated = await Customer.findById(id).select("-edits").lean();
    return NextResponse.json({ success: true, record: updated });
  } catch (error: any) {
    console.error("PATCH customer error:", error);
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 });
  }
}

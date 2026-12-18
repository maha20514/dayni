/* eslint-disable @typescript-eslint/no-explicit-any */
import { Schema } from "mongoose";

// Audit trail kept on each editable record: who changed what, when, from → to.
export const EditLogSchema = new Schema(
  {
    at: { type: Date, default: Date.now },
    by: { type: String, default: "" },
    changes: [
      {
        _id: false,
        field: { type: String, required: true },
        from: { type: Schema.Types.Mixed },
        to: { type: Schema.Types.Mixed },
      },
    ],
  },
  { _id: false }
);

const same = (a: any, b: any) => {
  if (a instanceof Date || b instanceof Date) {
    const ta = a ? new Date(a).getTime() : null;
    const tb = b ? new Date(b).getTime() : null;
    return ta === tb;
  }
  return (a ?? "") === (b ?? "");
};

/** Compare old doc values with the new ones and list only what actually changed. */
export function diffChanges(
  before: Record<string, any>,
  after: Record<string, any>
): { field: string; from: any; to: any }[] {
  const out: { field: string; from: any; to: any }[] = [];
  for (const field of Object.keys(after)) {
    if (!same(before[field], after[field])) {
      out.push({ field, from: before[field] ?? null, to: after[field] ?? null });
    }
  }
  return out;
}

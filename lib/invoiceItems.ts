export type InvoiceItem = { name: string; qty: number; price: number };

export function cleanItems(raw: unknown): InvoiceItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 100)
    .map((i) => ({ name: String(i?.name || "").trim().slice(0, 120), qty: Number(i?.qty), price: Number(i?.price) }))
    .filter((i) => i.name && i.qty > 0 && i.price > 0 && Number.isFinite(i.qty * i.price));
}

export const itemsTotal = (items: InvoiceItem[]) =>
  Math.round(items.reduce((s, i) => s + i.qty * i.price, 0) * 100) / 100;

export const itemsSummary = (items: InvoiceItem[]) => items.map((i) => i.name).join("، ");

// Old invoices (or ones whose total was edited later) show as a single line.
export function shownItems(inv: { items?: InvoiceItem[]; amount: number; description?: string }): InvoiceItem[] {
  const items = inv.items || [];
  if (items.length && Math.abs(itemsTotal(items) - Number(inv.amount)) < 0.01) return items;
  return [{ name: inv.description || "", qty: 1, price: Number(inv.amount) }];
}

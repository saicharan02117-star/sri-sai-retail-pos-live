import type { Bill } from './types';
import { activeBills, istDay } from './metrics';

export interface Product { name: string; price: number; brand?: string; category?: string; unit?: string; mrp?: number; cost?: number; minStock?: number; expiry?: string; supplier?: string }
export interface Movement { id: string; code: string; qty: number; reason: 'opening' | 'adjustment' | 'damaged' | 'expired' | 'purchase'; time: number; note?: string }
export interface Supplier { id: string; name: string; phone: string }
export interface Purchase { id: string; supplierId: string; code: string; qty: number; unitCost: number; paid: number; time: number } // paise
export interface Expense { id: string; date: string; category: string; amount: number; note: string } // paise
export interface SupplierPayment { id: string; supplierId: string; amount: number; time: number }

/** Stock exists only once a movement is recorded. Sales made after the first movement are deducted; cancelled bills are not. */
export function stockOf(code: string, movements: Movement[], bills: Bill[]): number | null {
  const mine = movements.filter(m => m.code === code);
  if (!mine.length) return null;
  const since = Math.min(...mine.map(m => m.time));
  let qty = mine.reduce((n, m) => n + m.qty, 0);
  for (const b of activeBills(bills)) if (b.time >= since) for (const l of b.lines) if (l.code === code) qty -= l.qty;
  return Math.round(qty * 1000) / 1000;
}

export const supplierDue = (id: string, purchases: Purchase[], payments: SupplierPayment[]): number =>
  purchases.filter(p => p.supplierId === id).reduce((n, p) => n + Math.round(p.qty * p.unitCost) - p.paid, 0)
  - payments.filter(p => p.supplierId === id).reduce((n, p) => n + p.amount, 0);

/** Profit uses only bills where every line has a recorded cost. Nothing is estimated. */
export function profitReport(bills: Bill[], expenses: Expense[], from: string, to: string) {
  const inRange = (d: string) => d >= from && d <= to;
  const list = activeBills(bills).filter(b => inRange(istDay(b.time)));
  let revenue = 0, cost = 0, costed = 0, sales = 0, gst = 0;
  for (const b of list) {
    sales += b.total; gst += b.gst;
    const costs = b.lines.map(l => (l as { cost?: number }).cost);
    if (costs.every(c => typeof c === 'number')) {
      costed++; revenue += b.sub - b.disc;
      cost += b.lines.reduce((n, l, i) => n + Math.round(costs[i]! * l.qty), 0);
    }
  }
  const spent = expenses.filter(e => inRange(e.date)).reduce((n, e) => n + e.amount, 0);
  const gross = costed ? revenue - cost : null;
  const complete = list.length > 0 && costed === list.length;
  return { bills: list.length, costed, sales, gst, spent, gross, net: complete ? gross! - spent : null };
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  const s = text.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
export const toCsv = (rows: unknown[][]): string => '﻿' + rows.map(r => r.map(v => {
  let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`;
}).join(',')).join('\r\n');

export const CSV_HEAD = ['barcode', 'name', 'price', 'brand', 'category', 'unit', 'mrp', 'cost', 'minStock', 'expiry', 'supplier'] as const;
/** Validates every row first. Existing barcodes are skipped, never overwritten. */
export function importProducts(text: string, existing: Record<string, unknown>) {
  const [head = [], ...rows] = parseCsv(text);
  const col = (n: string) => head.findIndex(h => h.trim().toLowerCase() === n.toLowerCase());
  const add: Record<string, Product> = {}, errors: string[] = [];
  if (['barcode', 'name', 'price'].some(n => col(n) < 0)) return { add, errors: ['The header must include barcode, name and price.'] };
  rows.forEach((r, i) => {
    const get = (n: string) => (r[col(n)] ?? '').trim();
    const code = get('barcode'), name = get('name'), price = Number(get('price'));
    const bad = (why: string) => errors.push(`Row ${i + 2}: ${why}`);
    if (!code || code === '__proto__' || !name || !(price > 0)) return bad('needs barcode, name and a price above 0');
    if (Object.hasOwn(existing, code) || Object.hasOwn(add, code)) return bad(`barcode ${code} already exists`);
    const p: Product = { name, price };
    for (const k of ['brand', 'category', 'unit', 'supplier'] as const) if (get(k)) p[k] = get(k);
    for (const k of ['mrp', 'cost', 'minStock'] as const) if (get(k)) { const v = Number(get(k)); if (!(v >= 0)) return bad(`${k} is not a valid number`); p[k] = v; }
    if (get('expiry')) { if (!/^\d{4}-\d{2}-\d{2}$/.test(get('expiry'))) return bad('expiry must be YYYY-MM-DD'); p.expiry = get('expiry'); }
    add[code] = p;
  });
  return { add, errors };
}

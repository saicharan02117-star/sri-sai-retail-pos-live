/** Writes always re-read the saved data first and keep every field they do not own. */
import { STORAGE_KEY } from './store';
import type { Product, Movement, Supplier, Purchase, Expense, SupplierPayment } from '../domain/business';
import type { Bill } from '../domain/types';
export interface Db { items: Record<string, Product>; bills: Bill[]; movements: Movement[]; suppliers: Supplier[]; purchases: Purchase[]; expenses: Expense[]; supplierPayments: SupplierPayment[] }
export function readDb(): Db {
  const d = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('Saved data has an unknown format.');
  for (const k of ['bills', 'movements', 'suppliers', 'purchases', 'expenses', 'supplierPayments']) {
    if (d[k] === undefined) d[k] = [];
    if (!Array.isArray(d[k])) throw new Error(`Saved ${k} data is damaged.`);
  }
  d.items ??= {};
  return d;
}
export function updateDb(change: (d: Db) => void): void {
  const d = readDb(); change(d); localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
}

/** Product photos live in IndexedDB, one per barcode, as resized JPEG data URLs. */
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('retail_photos', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
export async function savePhotos(entries: [string, string | null][]): Promise<void> {
  const db = await open();
  await new Promise<void>((ok, no) => {
    const tx = db.transaction('photos', 'readwrite'), s = tx.objectStore('photos');
    for (const [k, v] of entries) v === null ? s.delete(k) : s.put(v, k);
    tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error);
  });
  db.close();
}
export async function allPhotos(): Promise<Record<string, string>> {
  const db = await open();
  return new Promise((ok, no) => {
    const out: Record<string, string> = {}, r = db.transaction('photos').objectStore('photos').openCursor();
    r.onsuccess = () => { const c = r.result; if (c) { out[String(c.key)] = c.value; c.continue(); } else { db.close(); ok(out); } };
    r.onerror = () => no(r.error);
  });
}

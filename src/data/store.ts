/** Read-only view of the saved data. Only the billing screens write, so the shell can never overwrite it. */
import type { ShopData, Bill, CreditPayment } from '../domain/types';

export const STORAGE_KEY = 'scanbill_v1'; // unchanged from the first version, so saved data carries over

export const DEFAULT_SETTINGS = {
  name: 'Sri Sai Kiranam and General Stores', phone: '9912512859', addr: '', gstin: '', upi: '', gst: 0,
};

export type LoadResult = { ok: true; data: ShopData } | { ok: false; error: string };

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isBill = (v: unknown): v is Bill =>
  isObject(v) && Number.isFinite(v.total) && Number.isFinite(v.time) && Array.isArray(v.lines);
const isPayment = (v: unknown): v is CreditPayment =>
  isObject(v) && typeof v.key === 'string' && Number.isFinite(v.amount) && Number.isFinite(v.time);

export function parseShopData(raw: string | null): LoadResult {
  let parsed: unknown;
  try { parsed = raw === null ? {} : JSON.parse(raw); }
  catch { return { ok: false, error: 'Saved data could not be read.' }; }
  if (!isObject(parsed)) return { ok: false, error: 'Saved data has an unknown format.' };
  const settings = { ...DEFAULT_SETTINGS, ...(isObject(parsed.settings) ? parsed.settings : {}) };
  if (settings.name === 'My Kirana Store') settings.name = DEFAULT_SETTINGS.name;
  const bills = Array.isArray(parsed.bills) ? parsed.bills : [];
  const payments = Array.isArray(parsed.payments) ? parsed.payments : [];
  if (!bills.every(isBill) || !payments.every(isPayment))
    return { ok: false, error: 'Some saved bills or payments are damaged.' };
  return { ok: true, data: {
    settings, bills, payments,
    productCount: isObject(parsed.items) ? Object.keys(parsed.items).length : 0,
    lastBackup: typeof parsed.lastBackup === 'number' ? parsed.lastBackup : null,
    dark: parsed.dark === true,
  } };
}

export function loadShopData(): LoadResult {
  try { return parseShopData(localStorage.getItem(STORAGE_KEY)); }
  catch { return { ok: false, error: 'This browser is blocking storage.' }; }
}

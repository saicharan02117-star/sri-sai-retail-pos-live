import type { Bill, CreditPayment, PayMode } from './types';

const DAY = 86_400_000;
/** Calendar day in India as YYYY-MM-DD, independent of the device time zone. */
export const istDay = (time: number): string =>
  new Date(time).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

const sum = <T>(list: T[], f: (x: T) => number): number => list.reduce((n, x) => n + f(x), 0);
export const activeBills = (bills: Bill[]): Bill[] => bills.filter(b => !b.cancelled);

export function daySummary(bills: Bill[], payments: CreditPayment[], now: number) {
  const today = istDay(now);
  const list = activeBills(bills).filter(b => istDay(b.time) === today);
  const sales = sum(list, b => b.total);
  const byMode: Record<PayMode, number> = { upi: 0, cash: 0, udhaar: 0 };
  for (const b of list) byMode[b.mode] += b.total;
  return {
    sales, count: list.length,
    average: list.length ? Math.round(sales / list.length) : 0,
    byMode,
    collected: sum(payments.filter(p => istDay(p.time) === today), p => p.amount),
  };
}

export function salesByDay(bills: Bill[], now: number, days: number) {
  const totals = new Map<string, number>();
  for (const b of activeBills(bills)) totals.set(istDay(b.time), (totals.get(istDay(b.time)) ?? 0) + b.total);
  return Array.from({ length: days }, (_, i) => {
    const time = now - (days - 1 - i) * DAY;
    return { day: istDay(time), time, total: totals.get(istDay(time)) ?? 0 };
  });
}

/** Ranked by line value before bill-level discount and GST. */
export function topProducts(bills: Bill[], limit = 5) {
  const map = new Map<string, { name: string; times: number; value: number }>();
  for (const b of activeBills(bills)) for (const l of b.lines) {
    const x = map.get(l.name) ?? { name: l.name, times: 0, value: 0 };
    x.times += l.qty; x.value += Math.round(l.paise * l.qty);
    map.set(l.name, x);
  }
  return [...map.values()].sort((a, b) => b.value - a.value).slice(0, limit);
}

/** Customers are matched by name + phone, the same rule the billing ledger uses. */
export function creditPosition(bills: Bill[], payments: CreditPayment[]) {
  const due = new Map<string, number>();
  for (const b of activeBills(bills)) if (b.mode === 'udhaar') {
    const key = b.customer.trim().toLowerCase() + '|' + (b.phone || '');
    due.set(key, (due.get(key) ?? 0) + b.total);
  }
  for (const p of payments) due.set(p.key, (due.get(p.key) ?? 0) - p.amount);
  const values = [...due.values()];
  return {
    outstanding: sum(values.filter(v => v > 0), v => v),
    customers: values.filter(v => v > 0).length,
    advances: -sum(values.filter(v => v < 0), v => v),
  };
}

export const backupDue = (lastBackup: number | null, hasData: boolean, now: number): boolean =>
  hasData && (lastBackup === null || now - lastBackup > 7 * DAY);

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { istDay, daySummary, salesByDay, topProducts, creditPosition, backupDue } from '../src/domain/metrics';
import { parseShopData } from '../src/data/store';
import type { Bill } from '../src/domain/types';

const now = Date.parse('2026-12-01T12:00:00+05:30');
const bill = (over: Partial<Bill>): Bill => ({ id: 'a', no: 'SB-1', time: now, lines: [], sub: 0, disc: 0, gstRate: 0, gst: 0, total: 0, mode: 'cash', customer: '', phone: '', ...over });

test('day boundary follows India time', () => {
  assert.equal(istDay(Date.parse('2026-11-30T18:29:59Z')), '2026-11-30');
  assert.equal(istDay(Date.parse('2026-11-30T18:30:00Z')), '2026-12-01');
});
test('today summary ignores cancelled and older bills', () => {
  const s = daySummary([bill({ total: 10000 }), bill({ total: 5001, mode: 'upi' }), bill({ total: 999, cancelled: true }), bill({ total: 700, time: now - 864e5 })], [], now);
  assert.deepEqual([s.sales, s.count, s.average, s.byMode.upi, s.byMode.cash], [15001, 2, 7501, 5001, 10000]);
});
test('empty data gives zeros', () => {
  assert.equal(daySummary([], [], now).average, 0);
  assert.equal(salesByDay([], now, 30).length, 30);
});
test('top products add values', () => {
  const t = topProducts([bill({ lines: [{ name: 'Dal', paise: 12000, qty: 1 }, { name: 'Soap', paise: 3500, qty: 4 }] })]);
  assert.deepEqual(t.map(x => [x.name, x.value]), [['Soap', 14000], ['Dal', 12000]]);
});
test('credit: part payment, then cancellation becomes an advance', () => {
  const pay = [{ key: 'ravi|', amount: 400, mode: 'cash' as const, time: now }];
  const b = bill({ mode: 'udhaar', customer: 'Ravi', total: 1000 });
  assert.equal(creditPosition([b], pay).outstanding, 600);
  assert.deepEqual(creditPosition([{ ...b, cancelled: true }], pay), { outstanding: 0, customers: 0, advances: 400 });
});
test('backup reminder', () => {
  assert.equal(backupDue(null, false, now), false);
  assert.equal(backupDue(null, true, now), true);
  assert.equal(backupDue(now - 8 * 864e5, true, now), true);
  assert.equal(backupDue(now - 864e5, true, now), false);
});
test('damaged data is reported, not replaced', () => {
  assert.equal(parseShopData('{oops').ok, false);
  assert.equal(parseShopData('{"bills":[{"total":"x"}]}').ok, false);
});
test('old default name is updated; a custom name is kept', () => {
  const a = parseShopData('{"settings":{"name":"My Kirana Store"}}'), b = parseShopData('{"settings":{"name":"My Own Name"}}');
  assert.ok(a.ok && b.ok);
  assert.equal(a.data.settings.name, 'Sri Sai Kiranam and General Stores');
  assert.equal(b.data.settings.name, 'My Own Name');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stockOf, supplierDue, profitReport, parseCsv, toCsv, importProducts } from '../src/domain/business';
import type { Bill } from '../src/domain/types';
const t = Date.parse('2026-12-01T12:00:00+05:30');
const bill = (o: object): Bill => ({ id: 'b', no: '1', time: t, lines: [{ code: 'x', name: 'X', paise: 1000, qty: 3, cost: 700 } as never], sub: 3000, disc: 100, gstRate: 0, gst: 0, total: 2900, mode: 'cash', customer: '', phone: '', ...o });
test('stock: untracked, deduction, cancelled and earlier bills', () => {
  const m = [{ id: 'm', code: 'x', qty: 10, reason: 'opening' as const, time: t - 1 }];
  assert.equal(stockOf('x', [], [bill({})]), null);
  assert.equal(stockOf('x', m, [bill({}), bill({ cancelled: true }), bill({ time: t - 100 })]), 7);
});
test('supplier balance', () => assert.equal(supplierDue('s', [{ id: 'p', supplierId: 's', code: 'x', qty: 5, unitCost: 200, paid: 300, time: t }], [{ id: 'q', supplierId: 's', amount: 100, time: t }]), 600));
test('profit is complete only when every line has cost', () => {
  const e = [{ id: 'e', date: '2026-12-01', category: 'Rent', amount: 500, note: '' }];
  const full = profitReport([bill({})], e, '2026-12-01', '2026-12-01');
  assert.deepEqual([full.gross, full.net], [800, 300]);
  const mixed = profitReport([bill({}), bill({ lines: [{ name: 'L', paise: 5, qty: 1 }] })], e, '2026-12-01', '2026-12-01');
  assert.deepEqual([mixed.gross, mixed.net, mixed.costed], [800, null, 1]);
  assert.equal(profitReport([], e, '2026-12-01', '2026-12-01').gross, null);
});
test('CSV round trip with quotes, commas and formula guard', () => {
  assert.deepEqual(parseCsv(toCsv([['a,b', 'say "hi"', '=1+1']])), [['a,b', 'say "hi"', "'=1+1"]]);
});
test('CSV import validates and never overwrites', () => {
  const r = importProducts('barcode,name,price,cost\n1,A,10,8\n1,Dup,5,\n2,B,0,\n3,Old,5,\n4,C,5,abc', { '3': {} });
  assert.deepEqual(Object.keys(r.add), ['1']); assert.equal(r.errors.length, 4);
});

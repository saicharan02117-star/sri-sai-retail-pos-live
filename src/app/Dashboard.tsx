import { useState } from 'react';
import type { ShopData, PayMode } from '../domain/types';
import { daySummary, salesByDay, topProducts, creditPosition, backupDue } from '../domain/metrics';
import { formatRupees as rs } from '../domain/money';
import { Card, Stat, Empty, Notice } from '../ui/components';

const MODE: Record<PayMode, string> = { upi: 'UPI', cash: 'Cash', udhaar: 'Credit' };
const date = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...o });

export function Dashboard({ data, now, go }: { data: ShopData; now: number; go: (id: string) => void }) {
  const [range, setRange] = useState(7);
  const today = daySummary(data.bills, data.payments, now);
  const trend = salesByDay(data.bills, now, range);
  const max = Math.max(1, ...trend.map(d => d.total));
  const periodTotal = trend.reduce((n, d) => n + d.total, 0);
  const periodDays = new Set(trend.map(d => d.day));
  const top = topProducts(data.bills.filter(b => periodDays.has(new Date(b.time).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }))));
  const credit = creditPosition(data.bills, data.payments);
  const recent = data.bills.slice(-8).reverse();
  return (
    <>
      <div className="page-head">
        <div><h1>Dashboard</h1><p>{date(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
        <button className="primary" onClick={() => go('billing')}>New bill</button>
      </div>
      {!data.settings.upi && <Notice action="Open Settings" onAction={() => go('settings')}>Add your UPI ID to show payment QR codes.</Notice>}
      {!data.settings.addr && <Notice action="Open Settings" onAction={() => go('settings')}>Add your shop address so it prints on bills.</Notice>}
      {backupDue(data.lastBackup, data.bills.length + data.productCount > 0, now) &&
        <Notice action="Open Settings" onAction={() => go('settings')}>{data.lastBackup ? 'Your last backup is more than 7 days old.' : 'No backup has been taken yet.'}</Notice>}

      <div className="stats">
        <Stat label="Today's sales" value={rs(today.sales)} hint="Includes credit sales" />
        <Stat label="Bills today" value={String(today.count)} />
        <Stat label="Average bill value" value={rs(today.average)} />
        <Stat label="Outstanding credit" value={rs(credit.outstanding)} hint={`${credit.customers} customer(s)` + (credit.advances ? `, advances ${rs(credit.advances)}` : '')} />
      </div>

      <div className="columns">
        <Card title="Sales trend" action={
          <div className="segment">{[7, 30].map(n => <button key={n} aria-pressed={range === n} onClick={() => setRange(n)}>{n} days</button>)}</div>}>
          <p className="muted">Total: <strong>{rs(periodTotal)}</strong></p>
          <div className="chart" role="img" aria-label={`Sales for the last ${range} days, total ${rs(periodTotal)}`}>
            {trend.map(d => <div className="bar" key={d.day} title={`${date(d.time, { day: 'numeric', month: 'short' })}: ${rs(d.total)}`}><i style={{ height: `${(d.total / max) * 100}%` }} /></div>)}
          </div>
          <div className="axis"><span>{date(trend[0]!.time, { day: 'numeric', month: 'short' })}</span><span>Highest day: {rs(periodTotal ? max : 0)}</span><span>Today</span></div>
        </Card>
        <Card title="Today by payment type">
          <table><tbody>
            {(Object.keys(MODE) as PayMode[]).map(m => <tr key={m}><td>{MODE[m]}</td><td className="num">{rs(today.byMode[m])}</td></tr>)}
            <tr><td>Old credit collected</td><td className="num">{rs(today.collected)}</td></tr>
          </tbody></table>
          <p className="muted">UPI figures are bills you confirmed by hand. Match them with your bank or UPI app.</p>
        </Card>
      </div>

      <div className="columns">
        <Card title="Recent bills" action={<button onClick={() => go('sales')}>View sales</button>}>
          {recent.length === 0 ? <Empty>No bills yet. Saved bills appear here.</Empty> :
            <div className="scroll"><table>
              <thead><tr><th>Bill</th><th>Time</th><th>Payment</th><th className="num">Amount</th></tr></thead>
              <tbody>{recent.map(b => <tr key={b.id} className={b.cancelled ? 'void' : ''}>
                <td>{b.no}</td><td>{date(b.time, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                <td>{b.cancelled ? 'Cancelled' : MODE[b.mode]}</td><td className="num">{rs(b.total)}</td></tr>)}</tbody>
            </table></div>}
        </Card>
        <Card title={`Top products, ${range} days`}>
          {top.length === 0 ? <Empty>No sales in this period.</Empty> :
            <table><thead><tr><th>Product</th><th className="num">Times added</th><th className="num">Value</th></tr></thead>
              <tbody>{top.map(p => <tr key={p.name}><td>{p.name}</td><td className="num">{p.times}</td><td className="num">{rs(p.value)}</td></tr>)}</tbody></table>}
          <p className="muted">Value is before bill discount and GST. Saved packet products: {data.productCount}.</p>
        </Card>
      </div>
    </>
  );
}

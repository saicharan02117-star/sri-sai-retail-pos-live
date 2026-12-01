import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { readDb, updateDb, savePhotos, allPhotos, type Db } from '../data/db';
import { stockOf, supplierDue, profitReport, importProducts, toCsv, CSV_HEAD, type Product, type Movement } from '../domain/business';
import { istDay } from '../domain/metrics';
import { formatRupees as rs } from '../domain/money';
import { Card, Stat, Empty } from '../ui/components';

const uid = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
const paise = (v: string) => Math.round(Number(v) * 100);
function download(name: string, text: string, type = 'text/csv') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/** Saves, then reloads. Shows a message if the browser refuses the write. */
function useDb() {
  const [db, setDb] = useState<Db>(readDb);
  const save = (change: (d: Db) => void) => {
    try { updateDb(change); setDb(readDb()); return true; }
    catch { alert('Could not save. Browser storage may be full or blocked.'); return false; }
  };
  return [db, save] as const;
}
type F = { name: string; label: string; type?: string; options?: [string, string][]; required?: boolean; value?: string | number; readOnly?: boolean };
function Form({ fields, submit, onSubmit, extra }: { fields: F[]; submit: string; onSubmit: (v: Record<string, string>) => boolean; extra?: ReactNode }) {
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget;
    const v: Record<string, string> = {}; new FormData(form).forEach((x, k) => { if (typeof x === 'string') v[k] = x.trim(); });
    if (fields.some(f => f.required && !v[f.name])) return alert('Please fill all required fields.');
    if (onSubmit(v)) form.reset();
  };
  return <form className="form" onSubmit={send}>
    {fields.map(f => <label key={f.name}>{f.label}{f.required ? ' *' : ''}
      {f.options ? <select name={f.name} required={f.required} defaultValue={f.value}>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        : <input name={f.name} type={f.type ?? 'text'} required={f.required} readOnly={f.readOnly} defaultValue={f.value} {...(f.type === 'number' ? { step: 'any', min: f.name === 'qty' ? undefined : 0 } : {})} />}</label>)}
    {extra}<button className="primary">{submit}</button>
  </form>;
}
const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => rows.length === 0 ? <Empty>No records yet.</Empty> :
  <div className="scroll"><table><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>;
const Head = ({ title, children }: { title: string; children?: ReactNode }) => <div className="page-head"><h1>{title}</h1><div className="actions">{children}</div></div>;
const FileButton = ({ label, accept, onFile }: { label: string; accept: string; onFile: (f: File) => void }) =>
  <label className="filebtn">{label}<input type="file" accept={accept} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} /></label>;

async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file), k = Math.min(1, 640 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.75);
}

export function Catalogue() {
  const [db, save] = useDb();
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [brand, setBrand] = useState(''), [max, setMax] = useState('');
  const [grid, setGrid] = useState(true);
  const [edit, setEdit] = useState<{ code: string; p: Partial<Product>; isNew: boolean } | null>(null);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const [report, setReport] = useState<string[]>([]);
  const loadPhotos = () => allPhotos().then(setPhotos).catch(() => setReport(['Photo storage is not available in this browser.']));
  useEffect(() => { loadPhotos(); }, []);
  const all = Object.entries(db.items);
  const uniq = (k: 'category' | 'brand') => [...new Set(all.map(([, p]) => p[k]).filter(Boolean) as string[])].sort();
  const shown = all.filter(([c, p]) => (c + ' ' + p.name).toLowerCase().includes(q.toLowerCase()) && (!cat || p.category === cat) && (!brand || p.brand === brand) && (!max || p.price <= Number(max)));
  const start = (code: string, p: Partial<Product>, isNew: boolean) => { setPhoto(undefined); setEdit({ code, p, isNew }); scrollTo(0, 0); };
  const exportRows = (list: [string, Product][]) => toCsv([[...CSV_HEAD], ...list.map(([c, p]) => CSV_HEAD.map(k => k === 'barcode' ? c : p[k]))]);

  const submit = (v: Record<string, string>) => {
    const code = edit!.isNew ? (v.barcode || 'SKU-' + uid().slice(0, 8).toUpperCase()) : edit!.code;
    if (code === '__proto__' || !(Number(v.price) > 0)) { alert('Enter a valid barcode and a price above 0.'); return false; }
    if (edit!.isNew && Object.hasOwn(readDb().items, code)) { alert('This barcode is already registered.'); return false; }
    const p: Product = { name: v.name!, price: Number(v.price) };
    for (const k of ['brand', 'category', 'unit', 'supplier', 'expiry'] as const) if (v[k]) p[k] = v[k];
    for (const k of ['mrp', 'cost', 'minStock'] as const) if (v[k]) p[k] = Number(v[k]);
    if (p.mrp !== undefined && p.price > p.mrp && !confirm('Selling price is above MRP. Save anyway?')) return false;
    if (!save(d => { d.items[code] = p; })) return false;
    if (photo !== undefined) savePhotos([[code, photo]]).then(loadPhotos).catch(() => alert('Product saved, but the photo could not be saved.'));
    setEdit(null); return true;
  };
  const val = (k: keyof Product) => edit?.p[k] ?? '';
  return <>
    <Head title="Product Catalogue">
      <button className="primary" onClick={() => start('', {}, true)}>Add product</button>
      <FileButton label="Import CSV" accept=".csv" onFile={async f => {
        const r = importProducts(await f.text(), readDb().items), n = Object.keys(r.add).length;
        if (n) save(d => { Object.assign(d.items, r.add); });
        setReport([`Imported ${n} product(s). Skipped ${r.errors.length}.`, ...r.errors.slice(0, 20)]);
      }} />
      <button onClick={() => download('products-template.csv', toCsv([[...CSV_HEAD], ['8900000000012', 'Sample Biscuit', 10, 'Brand', 'Snacks', 'piece', 10, 8, 5, '2027-06-30', 'Supplier name']]))}>CSV template</button>
      <button onClick={() => download('products.csv', exportRows(all))}>Export CSV</button>
      <button onClick={async () => download('product-photos.json', JSON.stringify({ type: 'retail-photos', photos: await allPhotos() }), 'application/json')}>Back up photos</button>
      <FileButton label="Restore photos" accept=".json" onFile={async f => {
        try {
          const d = JSON.parse(await f.text());
          const list = Object.entries(d.photos ?? {}).filter((e): e is [string, string] => typeof e[1] === 'string' && e[1].startsWith('data:image/'));
          if (d.type !== 'retail-photos') throw 0;
          await savePhotos(list); await loadPhotos(); setReport([`Restored ${list.length} photo(s).`]);
        } catch { setReport(['That is not a valid photo backup.']); }
      }} />
    </Head>
    {report.length > 0 && <div className="notice" role="status"><div>{report.map(r => <div key={r}>{r}</div>)}</div><button onClick={() => setReport([])}>Close</button></div>}
    {edit && <Card title={edit.isNew ? 'New product' : 'Edit product'} action={<button onClick={() => setEdit(null)}>Cancel</button>}>
      <Form key={(edit.isNew ? 'new' : edit.code) + String(edit.p.name)} submit="Save product" onSubmit={submit} fields={[
        { name: 'name', label: 'Product name', required: true, value: val('name') },
        { name: 'barcode', label: 'Barcode (blank = automatic SKU)', value: edit.code, readOnly: !edit.isNew },
        { name: 'price', label: 'Selling price (₹)', type: 'number', required: true, value: val('price') },
        { name: 'mrp', label: 'MRP (₹)', type: 'number', value: val('mrp') },
        { name: 'cost', label: 'Purchase price (₹)', type: 'number', value: val('cost') },
        { name: 'brand', label: 'Brand', value: val('brand') }, { name: 'category', label: 'Category', value: val('category') },
        { name: 'unit', label: 'Unit (piece, 500 g...)', value: val('unit') }, { name: 'supplier', label: 'Supplier', value: val('supplier') },
        { name: 'minStock', label: 'Low-stock level', type: 'number', value: val('minStock') }, { name: 'expiry', label: 'Expiry date', type: 'date', value: val('expiry') },
      ]} extra={<div className="photo-pick">
        {(photo ?? (photo === undefined ? photos[edit.code] : null)) && <><img src={photo ?? photos[edit.code]} alt="Product" /><button type="button" onClick={() => setPhoto(null)}>Remove photo</button></>}
        <FileButton label="Add photo (camera or gallery)" accept="image/*" onFile={f => shrink(f).then(setPhoto).catch(() => alert('This image could not be read.'))} /></div>} />
    </Card>}
    <div className="filters">
      <input aria-label="Search products" placeholder="Search name or barcode" value={q} onChange={e => setQ(e.target.value)} />
      <select aria-label="Category" value={cat} onChange={e => setCat(e.target.value)}><option value="">All categories</option>{uniq('category').map(c => <option key={c}>{c}</option>)}</select>
      <select aria-label="Brand" value={brand} onChange={e => setBrand(e.target.value)}><option value="">All brands</option>{uniq('brand').map(c => <option key={c}>{c}</option>)}</select>
      <input aria-label="Maximum price" type="number" placeholder="Max price ₹" value={max} onChange={e => setMax(e.target.value)} />
      <button onClick={() => setGrid(!grid)}>{grid ? 'List view' : 'Grid view'}</button>
    </div>
    {shown.length === 0 && <Empty>No products found.</Empty>}
    <div className={grid ? 'grid' : 'list'}>{shown.slice(0, 200).map(([code, p]) => {
      const s = stockOf(code, db.movements, db.bills);
      return <article className="card product" key={code}>
        {photos[code] ? <img src={photos[code]} alt={p.name} /> : <div className="nophoto">No photo</div>}
        <div><strong>{p.name}</strong><span>{[p.brand, p.category, p.unit].filter(Boolean).join(' · ') || code}</span>
          <b>{rs(Math.round(p.price * 100))}</b><span>{s === null ? 'Stock not tracked' : `Stock: ${s}`}</span>
          <div className="actions"><button onClick={() => start(code, p, false)}>Edit</button><button onClick={() => start('', { ...p, name: p.name + ' (copy)' }, true)}>Duplicate</button>
            <button onClick={() => { if (confirm(`Delete "${p.name}"? Past bills are kept.`)) { save(d => { delete d.items[code]; d.movements = d.movements.filter(m => m.code !== code); }); savePhotos([[code, null]]).then(loadPhotos); } }}>Delete</button></div></div>
      </article>;
    })}</div>
    {shown.length > 200 && <p className="muted">Showing 200 of {shown.length}. Search or filter to see more.</p>}
  </>;
}

const productOptions = (db: Db): [string, string][] => [['', 'Select product'], ...Object.entries(db.items).map(([c, p]): [string, string] => [c, `${p.name} (${c})`])];

export function Inventory() {
  const [db, save] = useDb();
  const today = istDay(Date.now()), soon = istDay(Date.now() + 30 * 864e5);
  const rows = Object.entries(db.items).map(([code, p]) => ({ code, p, stock: stockOf(code, db.movements, db.bills) }));
  const tracked = rows.filter(r => r.stock !== null);
  const out = tracked.filter(r => r.stock! <= 0), low = tracked.filter(r => r.stock! > 0 && r.p.minStock !== undefined && r.stock! <= r.p.minStock);
  const expiring = rows.filter(r => r.p.expiry && r.p.expiry <= soon);
  const unpriced = tracked.filter(r => r.p.cost === undefined && r.stock! > 0).length;
  const value = tracked.reduce((n, r) => n + (r.p.cost !== undefined ? Math.round(Math.max(r.stock!, 0) * r.p.cost * 100) : 0), 0);
  return <>
    <Head title="Inventory"><button onClick={() => download('stock.csv', toCsv([['barcode', 'name', 'stock', 'minStock', 'expiry'], ...rows.map(r => [r.code, r.p.name, r.stock ?? 'not tracked', r.p.minStock, r.p.expiry])]))}>Export CSV</button></Head>
    <div className="stats">
      <Stat label="Out of stock" value={String(out.length)} /><Stat label="Low stock" value={String(low.length)} />
      <Stat label="Expired or within 30 days" value={String(expiring.length)} />
      <Stat label="Stock value at cost" value={rs(value)} hint={unpriced ? `Excludes ${unpriced} product(s) without cost` : 'Tracked products only'} />
    </div>
    <Card title="Stock entry">
      <Form submit="Record" fields={[
        { name: 'code', label: 'Product', options: productOptions(db), required: true },
        { name: 'reason', label: 'Type', options: [['opening', 'Opening stock (add)'], ['adjustment', 'Correction (+ or -)'], ['damaged', 'Damaged (remove)'], ['expired', 'Expired (remove)']] },
        { name: 'qty', label: 'Quantity', type: 'number', required: true }, { name: 'note', label: 'Note' },
      ]} onSubmit={v => {
        const reason = v.reason as Movement['reason']; let qty = Number(v.qty);
        const current = stockOf(v.code!, db.movements, db.bills);
        if (!qty || (reason !== 'adjustment' && qty < 0)) { alert('Enter a valid quantity.'); return false; }
        if (reason === 'opening' && current !== null) { alert('This product is already tracked. Use Correction.'); return false; }
        if (reason === 'damaged' || reason === 'expired') qty = -qty;
        if (reason !== 'opening' && (current ?? 0) + qty < 0) { alert('This would make stock negative.'); return false; }
        return save(d => { d.movements.push({ id: uid(), code: v.code!, qty, reason, time: Date.now(), note: v.note }); });
      }} />
      <p className="muted">Sales deduct stock for saved packet products. Loose items sold by weight are not tracked yet.</p>
    </Card>
    <Card title="Stock alerts"><Table head={['Product', 'Stock', 'Alert']} rows={[
      ...out.map(r => [r.p.name, r.stock, 'Out of stock']), ...low.map(r => [r.p.name, r.stock, `Reorder (level ${r.p.minStock})`]),
      ...expiring.map(r => [r.p.name, r.stock ?? '-', `${r.p.expiry! < today ? 'Expired' : 'Expires'} ${r.p.expiry}`])]} /></Card>
    <Card title="Movement history (latest 50)"><Table head={['Date', 'Product', 'Type', 'Quantity', 'Note']} rows={db.movements.slice(-50).reverse().map(m => [istDay(m.time), db.items[m.code]?.name ?? m.code, m.reason, m.qty, m.note])} /></Card>
  </>;
}

export function Purchases() {
  const [db, save] = useDb();
  const name = (id: string) => db.suppliers.find(s => s.id === id)?.name ?? '-';
  const supplierOptions: [string, string][] = [['', 'Select supplier'], ...db.suppliers.map((s): [string, string] => [s.id, s.name])];
  return <>
    <Head title="Suppliers and Purchases" />
    <div className="columns even">
      <Card title="Add supplier"><Form submit="Add supplier" fields={[{ name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Phone', type: 'tel' }]}
        onSubmit={v => {
          if (db.suppliers.some(s => s.name.toLowerCase() === v.name!.toLowerCase())) { alert('This supplier already exists.'); return false; }
          return save(d => { d.suppliers.push({ id: uid(), name: v.name!, phone: v.phone ?? '' }); });
        }} /></Card>
      <Card title="Pay supplier"><Form submit="Record payment" fields={[{ name: 'supplier', label: 'Supplier', options: supplierOptions, required: true }, { name: 'amount', label: 'Amount (₹)', type: 'number', required: true }]}
        onSubmit={v => {
          const a = paise(v.amount!);
          if (!(a > 0) || a > supplierDue(v.supplier!, db.purchases, db.supplierPayments)) { alert('Amount must be above 0 and not more than the balance.'); return false; }
          return save(d => { d.supplierPayments.push({ id: uid(), supplierId: v.supplier!, amount: a, time: Date.now() }); });
        }} /></Card>
    </div>
    <Card title="Record purchase (adds stock and updates purchase price)">
      <Form submit="Save purchase" fields={[
        { name: 'supplier', label: 'Supplier', options: supplierOptions, required: true }, { name: 'code', label: 'Product', options: productOptions(db), required: true },
        { name: 'qty', label: 'Quantity', type: 'number', required: true }, { name: 'cost', label: 'Cost per unit (₹)', type: 'number', required: true },
        { name: 'paid', label: 'Paid now (₹)', type: 'number', value: 0 },
      ]} onSubmit={v => {
        const qty = Number(v.qty), unitCost = paise(v.cost!), paid = paise(v.paid || '0');
        if (!(qty > 0) || !(unitCost >= 0) || paid < 0 || paid > Math.round(qty * unitCost)) { alert('Check quantity, cost and paid amount.'); return false; }
        const time = Date.now(), id = uid();
        return save(d => {
          d.purchases.push({ id, supplierId: v.supplier!, code: v.code!, qty, unitCost, paid, time });
          d.movements.push({ id: uid(), code: v.code!, qty, reason: 'purchase', time, note: name(v.supplier!) });
          d.items[v.code!]!.cost = unitCost / 100;
        });
      }} />
      <p className="muted">If you already hold stock of a product, record its opening stock in Inventory before its first purchase.</p>
    </Card>
    <Card title="Supplier balances"><Table head={['Supplier', 'Phone', 'You owe']} rows={db.suppliers.map(s => [s.name, s.phone, rs(supplierDue(s.id, db.purchases, db.supplierPayments))])} /></Card>
    <Card title="Purchase history"><Table head={['Date', 'Supplier', 'Product', 'Qty', 'Total', 'Paid now']} rows={db.purchases.slice().reverse().map(p => [istDay(p.time), name(p.supplierId), db.items[p.code]?.name ?? p.code, p.qty, rs(Math.round(p.qty * p.unitCost)), rs(p.paid)])} /></Card>
  </>;
}

export function Finance() {
  const [db, save] = useDb();
  const today = istDay(Date.now());
  const [from, setFrom] = useState(today.slice(0, 8) + '01'), [to, setTo] = useState(today);
  const r = profitReport(db.bills, db.expenses, from, to);
  return <>
    <Head title="Expenses and Profit"><button onClick={() => download('expenses.csv', toCsv([['date', 'category', 'amount', 'note'], ...db.expenses.map(e => [e.date, e.category, e.amount / 100, e.note])]))}>Export expenses</button></Head>
    <div className="filters"><label>From <input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><label>To <input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></div>
    <div className="stats">
      <Stat label="Sales" value={rs(r.sales)} hint={`${r.bills} bill(s), GST added ${rs(r.gst)}`} /><Stat label="Recorded expenses" value={rs(r.spent)} />
      <Stat label="Gross profit" value={r.gross === null ? 'Unavailable' : rs(r.gross)} hint={`Covers ${r.costed} of ${r.bills} bill(s) with full cost data`} />
      <Stat label="Net profit" value={r.net === null ? 'Unavailable' : rs(r.net)} hint={r.net === null ? 'Needs cost on every sale in this period' : 'Based on recorded expenses only'} />
    </div>
    <p className="muted">Add each product's purchase price before selling it. Loose items and quick items have no cost yet, so bills containing them are left out of profit. If your prices include GST, profit includes that tax.</p>
    <Card title="Add expense"><Form submit="Add expense" fields={[
      { name: 'date', label: 'Date', type: 'date', required: true, value: today },
      { name: 'category', label: 'Category', options: ['Rent', 'Electricity', 'Salary', 'Transport', 'Other'].map((x): [string, string] => [x, x]) },
      { name: 'amount', label: 'Amount (₹)', type: 'number', required: true }, { name: 'note', label: 'Note' },
    ]} onSubmit={v => paise(v.amount!) > 0 ? save(d => { d.expenses.push({ id: uid(), date: v.date!, category: v.category!, amount: paise(v.amount!), note: v.note ?? '' }); }) : (alert('Enter an amount above 0.'), false)} /></Card>
    <Card title="Expenses in this period"><Table head={['Date', 'Category', 'Note', 'Amount', '']} rows={db.expenses.filter(e => e.date >= from && e.date <= to).sort((a, b) => b.date.localeCompare(a.date)).map(e => [e.date, e.category, e.note, rs(e.amount),
      <button onClick={() => { if (confirm('Delete this expense?')) save(d => { d.expenses = d.expenses.filter(x => x.id !== e.id); }); }}>Delete</button>])} /></Card>
  </>;
}

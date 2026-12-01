import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SECTIONS } from './nav';
import { Dashboard } from './Dashboard';
import { Catalogue, Inventory, Purchases, Finance } from './modules';

const PAGES = { catalogue: Catalogue, inventory: Inventory, purchases: Purchases, finance: Finance };
import { loadShopData, STORAGE_KEY, DEFAULT_SETTINGS } from '../data/store';
import { Icon } from '../ui/components';

const fromHash = () => SECTIONS.find(s => s.id === location.hash.slice(1)) ?? SECTIONS[0]!;

function App() {
  const [section, setSection] = useState(fromHash);
  const [result, setResult] = useState(loadShopData);
  const [now, setNow] = useState(Date.now);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const refresh = () => { setResult(loadShopData()); setNow(Date.now()); };
    const onHash = () => { setSection(fromHash()); setMenu(false); refresh(); };
    const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY || e.key === null) refresh(); };
    addEventListener('hashchange', onHash); addEventListener('storage', onStorage); addEventListener('focus', refresh);
    const timer = setInterval(refresh, 60_000);
    return () => { removeEventListener('hashchange', onHash); removeEventListener('storage', onStorage); removeEventListener('focus', refresh); clearInterval(timer); };
  }, []);

  const Page = PAGES[section.id as keyof typeof PAGES];
  const go = (id: string) => { location.hash = id; };
  const settings = result.ok ? result.data.settings : DEFAULT_SETTINGS;
  useEffect(() => {
    document.documentElement.classList.toggle('dark', result.ok && result.data.dark);
    document.title = `${section.label} | ${settings.name}`;
  }, [result, section, settings.name]);

  return (
    <div className="shell">
      <header className="topbar">
        <button aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="menu" /></button>
        <strong>{settings.name}</strong>
      </header>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <aside className={menu ? 'sidebar open' : 'sidebar'}>
        <div className="brand"><strong>{settings.name}</strong><span>Phone: {settings.phone}</span></div>
        <nav aria-label="Main">
          {SECTIONS.map(s => <a key={s.id} href={`#${s.id}`} aria-current={s.id === section.id ? 'page' : undefined} onClick={() => setMenu(false)}><Icon name={s.icon} />{s.label}</a>)}
        </nav>
      </aside>
      <main className={section.billing ? 'content frame' : 'content'}>
        {section.billing
          ? <iframe key={section.id} title={section.label} src={`billing.html?embed=1#${section.billing}`} allow="camera" />
          : result.ok && Page ? <Page key={section.id} />
          : result.ok ? <Dashboard data={result.data} now={now} go={go} />
          : <div className="card error" role="alert"><h1>Dashboard unavailable</h1><p>{result.error} Nothing has been changed or deleted. Do not clear browser data. Restore your latest backup file from Settings if needed.</p></div>}
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<App />);

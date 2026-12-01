import type { ReactNode } from 'react';
import type { IconName } from '../app/nav';

const PATHS: Record<IconName, string> = {
  dashboard: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
  billing: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM8 8h8M8 12h8',
  products: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  sales: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6',
  menu: 'M4 6h16M4 12h16M4 18h16',
};
export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
);
export const Card = ({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) => (
  <section className="card">
    {title && <div className="card-head"><h2>{title}</h2>{action}</div>}
    {children}
  </section>
);
export const Stat = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <div className="card stat"><span>{label}</span><strong>{value}</strong>{hint && <small>{hint}</small>}</div>
);
export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;
export const Notice = ({ children, action, onAction }: { children: ReactNode; action: string; onAction: () => void }) => (
  <div className="notice" role="status"><span>{children}</span><button onClick={onAction}>{action}</button></div>
);

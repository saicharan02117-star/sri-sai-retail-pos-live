/** Only sections that work today are listed. Planned sections are tracked in docs/feature-checklist.md. */
export type BillingTab = 'bill' | 'items' | 'sales' | 'settings';
export interface Section { id: string; label: string; icon: IconName; billing?: BillingTab }
export type IconName = 'dashboard' | 'billing' | 'products' | 'sales' | 'settings' | 'menu';
export const SECTIONS: Section[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'billing', label: 'Billing / POS', icon: 'billing', billing: 'bill' },
  { id: 'catalogue', label: 'Product Catalogue', icon: 'products' },
  { id: 'inventory', label: 'Inventory', icon: 'products' },
  { id: 'purchases', label: 'Suppliers and Purchases', icon: 'billing' },
  { id: 'finance', label: 'Expenses and Profit', icon: 'sales' },
  { id: 'rates', label: 'Loose Item Rates', icon: 'products', billing: 'items' },
  { id: 'sales', label: 'Sales and Credit', icon: 'sales', billing: 'sales' },
  { id: 'settings', label: 'Settings', icon: 'settings', billing: 'settings' },
];

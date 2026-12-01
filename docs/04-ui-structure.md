# UI structure
Design system (src/ui/theme.css): navy sidebar, blue primary, white cards, 8px radius, system font, tabular figures, visible keyboard focus, no gradients. Dark theme follows the billing toggle.
Layout: fixed sidebar above 760px; menu drawer below. Stats 4 columns, 2 below 1000px.
Components: Card, Stat, Notice, Empty, Icon, tables, segmented control. Confirmations currently use browser dialogs; designed dialogs, loading states and form components come with Phase 2.

A section appears in the menu only when it works.

| Section | Today | Phase |
|---|---|---|
| Dashboard, Settings | Working | 1 |
| Billing / POS, Sales and Credit | Earlier billing features | 4 |
| Product Catalogue | Partial | 2 |
| Categories | Filter only | 2 |
| Inventory | Partial | 3 |
| Suppliers and Purchases | Partial | 5 |
| Expenses and Profit | Partial | 6 |
| Customers, Customer Credit | Basic ledger in Sales and Credit | 5 |
| Returns | Bill cancellation only | 6 |
| Reports | Dashboard, profit view, CSV | 7 |
| Employees, Notifications, AI Assistant, Digital Store | Not built | 8-9 |

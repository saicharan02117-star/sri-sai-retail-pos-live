# Implementation roadmap
A phase is done only when its features work, persist, validate input and have passing tests.

| Phase | Delivers | Features | Exit check |
|---|---|---|---|
| 1 (built) | Design system, structure, navigation, dashboard | foundation, parts of 101-108 | Type check, unit and browser tests |
| 2 | IndexedDB, migration, catalogue, photos, categories, brands, variants, CSV import/export | 1-20, 176, 178, section 14 | Photos survive reload; duplicate barcodes refused; old data counts match |
| 3 | Stock ledger, batches, expiry, locations, counts | 41-60, 177 | Stock equals sum of movements |
| 4 | React POS, item discounts, GST modes, split payments, A4/thermal | 21-40, 179, 180, 182-184 | Totals tested; real printer check |
| 5 | Customers, credit, suppliers, purchases | 61-84 | Ledger reconciliation |
| 6 | Returns, expenses, cashbook, profit | 85-100, 186 | Profit only with complete costs |
| 7 | Analytics and reports | 101-114, 189 | Reports match ledgers |
| 8 | Employees, notifications, automation, checklists | 129-138, 151-160, 185, 187 | Permissions tested (server enforcement completes in 10) |
| 9 | AI assistant, digital store, orders | 115-128, 139-150, 181, 190 | Needs backend: see note |
| 10 | Auth, sync, backups, security, PWA, deploy | 161-175, 188 | Two-device offline/online test; access-rule tests |

Recommended change: your order puts the backend in Phase 10, but Phase 8 permissions and Phase 9 orders cannot be secure without it. I suggest moving authentication, database and access rules (163, 165, 174) to just before Phase 8. Your order stays unless you agree.

## Where this release stands
Phase 1 is built. Parts of Phases 2, 3, 5 and 6 are built. No phase after 1 is complete. Phases 8-10 are largely or wholly pending. See feature-checklist.md.

# Technical architecture
## Current build
- React 19 + TypeScript shell, bundled with esbuild into dist/index.html.
- dist/billing.html: the earlier billing screens (plain JavaScript), shown inside the shell. They stay until Phase 4 rewrites them, so no feature is lost.
- Data: localStorage key `scanbill_v1`, written by billing and by the catalogue, inventory, purchase and expense screens (one is open at a time; React writes re-read first). Use one tab only.
- Product photos: IndexedDB database `retail_photos`, with a separate backup file.
- Not yet: Next.js, backend, login, moving records to IndexedDB, PWA, sync.

## Target
    Browser PWA (React + TypeScript)
      screens -> domain logic (pure, tested) -> repository -> IndexedDB (data, photos, outbox)
                                                              | sync when online
    Supabase: Auth | Postgres with row-level security | Storage (photos, backups) | server functions (secrets, AI, payments)

Framework: keep React; use Vite (or this esbuild setup) for the offline-first app. Next.js is worth adding for the public digital store in Phase 9. Next.js is not installed in the build environment used here.

## Offline and sync rules
- Every sale gets a UUID on the device. The server inserts it once (primary key) in one transaction with its lines, payments and stock movements. Retrying is safe.
- Stock is a ledger of movements, never an overwritten count. Two offline devices can oversell; show negative stock for review, do not hide it.
- Invoice numbers use a per-device or per-counter series so offline counters cannot clash.
- Edits to products and customers carry a version; conflicts are shown, not silently overwritten.

## Migration (Phase 2)
Export a backup, copy scanbill_v1 into IndexedDB, verify record counts and totals, keep the original untouched. Old bills have no purchase cost, so no profit is calculated for them.

# Sri Sai Kiranam and General Stores - Retail POS

## Folders
    dist/        ready to run: index.html + billing.html (keep both together)
    src/app      app shell, navigation, dashboard
    src/domain   types, money, dashboard calculations
    src/data     reading saved data
    src/ui       components and theme
    src/billing  billing screens and built-in QR library
    tests/       unit and browser tests
    docs/        analysis, architecture, schema, UI, roadmap, checklist, security

## Run (no install)
Unzip, keep both files in dist/ together, open dist/index.html in Chrome.
Using the first version? First take a backup there (Settings > Backup file). If your bills do not appear here, use Settings > Restore.

## Configure
Settings: shop name, phone, address, GST number, UPI ID, GST %. Test the UPI QR with a Rs 1 payment and confirm in your bank app.
GST is added ON TOP of prices. If your prices already include GST (MRP), leave GST % at 0 for now.

## Install and build (developers)
Needs Node 22. `npm install`, then `npm run build`, `npm run typecheck`, `npm test`.
Type checking covers src/domain and src/data only. For React files, add @types/react and @types/react-dom and include src in tsconfig.json.
Browser tests: need Python with playwright, pillow and opencv-python, plus a Playwright Chromium: `python3 tests/e2e.py` and `python3 tests/e2e_modules.py`.
There is no lockfile yet; commit the one npm creates.

## Daily order of work
1. Add products with purchase price (Product Catalogue or CSV).
2. Record opening stock (Inventory) BEFORE the first purchase or the next sale you want deducted.
3. Add suppliers and purchases. 4. Bill. 5. Add expenses and check profit.
Use one browser tab. Profit skips bills with loose or quick items.

## Test by hand
Product List: add a product. Billing: bill it and a loose item, take payment. Dashboard: totals match. Reload: data remains. Settings: back up. Also check camera scan, printer, WhatsApp and your phone.

## Deploy
Upload the dist folder to a static HTTPS host (for example Netlify Drop). The camera needs HTTPS.
Saved data belongs to one web address in one browser. A new address starts empty: back up first, then restore.

## Backup and recovery
Weekly, and before updating, take BOTH backups and keep copies away from the device:
1. Settings > Backup file (bills, products, stock, suppliers, purchases, expenses)
2. Product Catalogue > Back up photos
Restore the data file in Settings and the photo file with Product Catalogue > Restore photos.
Recover: open the app > Settings > Restore > choose the file. This REPLACES current data, so back up current data first.
If the dashboard says data is damaged, do not clear browser data. There is no automatic recovery yet.

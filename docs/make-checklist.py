"""Regenerates feature-checklist.md from requirements.txt and the statuses below."""
import re, pathlib
here = pathlib.Path(__file__).parent
text = (here/'requirements.txt').read_text().split('14. ADDITIONAL PRODUCT CATALOGUE REQUIREMENTS')[0]
T, P = 'Done, tested', 'Partial'
S = {
 22:(T,'Multi-line bill'), 25:(T,'Hold and resume'), 26:(P,'Several bills can be held; only one held bill tested'),
 34:(T,'Credit billing'), 66:(T,'Ledger by name + phone'), 67:(T,'Outstanding and advances'), 68:(T,'Partial collections'),
 102:(T,'Top 5 by line value'), 108:(T,"Today's average"),
 159:(T,'Dashboard reminder after 7 days or if never backed up'),
 5:(P,'Barcodes for packet products; no product QR management'), 19:(P,'Top products report only'),
 21:(P,'Typed/scanner-gun entry tested; camera and real scanner not tested'), 24:(P,'Enter and Esc only'),
 27:(P,'+ and - buttons; no direct quantity entry'), 28:(P,'Bill discount only'), 29:(P,'One GST rate added on top; no item rates or inclusive prices'),
 32:(P,'Cash and UPI, confirmed by hand; no card'), 33:(P,'Partial collection of credit only'), 35:(P,'Cancellation only; no refund records'),
 37:(P,'Basic receipt'), 38:(P,'58 mm layout; not tested on a printer'), 40:(P,'Message text built; sending in WhatsApp not tested'),
 96:(P,'On-screen list; no separate report'), 101:(P,"Today, 7 and 30 days; no weekly/monthly summaries"),
 156:(P,'Manual WhatsApp reminder; not sent automatically or tested in WhatsApp'),
 168:(P,'Billing code is local, but offline use is not tested; no PWA'), 172:(P,'JSON backup/restore and sales CSV, tested; not all data as CSV'),
}
S.update({9:(T,'MRP, purchase and selling price'),12:(T,'Validated import and template'),42:(T,'Packet products only'),43:(T,'From purchase entry'),47:(T,'Damaged stock entry'),73:(T,'Supplier registration'),78:(T,'Supplier payments'),79:(T,'Balances'),83:(T,'Stock added by purchase'),87:(T,'Expense entry'),92:(T,'Only bills with full cost data'),93:(T,'Only when all sales have cost; recorded expenses'),1:(P,'No fixed count, but browser storage is limited'),2:(P,'Gallery/file upload and reload tested; phone camera not tested'),4:(P,'Brand only'),6:(P,'Automatic code when barcode is blank; not tested'),14:(P,'Same barcode only'),15:(P,'One expiry date per product'),41:(P,'Packet products only; no loose stock'),44:(P,'On-screen list, not tested'),45:(P,'On-screen list, not tested'),46:(P,'Built, not tested'),48:(P,'Manual removal, not tested'),50:(P,'At latest cost, not tested'),51:(P,'Latest 50 entries, not tested'),53:(P,'Low-stock level, not tested'),56:(P,'30-day list, not tested'),74:(P,'Name and phone'),75:(P,'One combined history'),77:(P,'One product per entry; no invoice number or file'),88:(P,'Rent tested; same form for electricity'),89:(P,'Salary expense category only'),91:(P,'Gross and net only; no full statement'),94:(P,'GST total only, not tested'),97:(P,'On-screen balances'),151:(P,'Shown in Inventory only')})
phase = {}
for p, spec in {2:'1-20,176,178',3:'41-60,177',4:'21-40,179,180,182-184',5:'61-84',6:'85-100,186',7:'101-114,189',8:'129-138,151-160,185,187',9:'115-128,139-150,181,190',10:'161-175,188'}.items():
    for part in spec.split(','):
        a, _, b = part.partition('-')
        for n in range(int(a), int(b or a)+1): phase[n] = p
items = {int(n): s for n, s in re.findall(r'^(\d+)\. (.*[a-z].*)$', text, re.M) if not s.isupper()}
assert sorted(items) == list(range(1, 191)), len(items)
rows = [(n, items[n].rstrip('.'), *S.get(n, ('Pending', '')), phase[n]) for n in range(1, 191)]
count = lambda s: sum(r[2] == s for r in rows)
out = ['# Feature checklist', f'Done and tested: {count(T)} | Partial: {count(P)} | Pending: {count("Pending")} | Total: 190',
 '"Tested" means automated checks in desktop Chromium, including a phone-sized window. It does not mean tested on a real phone or hardware.', '',
 '| # | Feature | Status | Phase | Note |', '|--|--|--|--|--|']
out += [f'| {n} | {f} | {s} | {p} | {note} |' for n, f, s, note, p in rows]
out += ['', '## Additional catalogue requirements (section 14)', '| Requirement | Status |', '|--|--|',
 '| Name, brand, category, barcode, MRP, purchase price, selling price, unit, supplier, expiry fields | Built (supplier and unit are free text) |',
 '| One photo per product, kept in IndexedDB | Tested with file upload; phone camera not tested |',
 '| Search, category filter, CSV import, duplicate barcode refusal | Tested |',
 '| Grid/list, brand and price filters, SKU, edit, duplicate, delete, template, product CSV export | Built; only editing (from Loose Item Rates) is tested |',
 '| Available stock | Tested (Inventory) |', '| Product-wise discount and GST | Pending |']
(here/'feature-checklist.md').write_text('\n'.join(out)+'\n')
print(out[1])

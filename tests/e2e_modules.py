"""Browser test for catalogue, inventory, purchases and profit."""
import pathlib, tempfile
from PIL import Image
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
url = (root/'dist/index.html').as_uri(); tmp = tempfile.mkdtemp(); fails = []
Image.new('RGB',(1600,1200),(30,90,200)).save(f'{tmp}/p.png')
open(f'{tmp}/in.csv','w').write('barcode,name,price,cost,category\n222,Imported Rice,60,50,Grocery\n111,Duplicate,5,,\n')
def check(n, ok, info=''):
    print(('PASS ' if ok else 'FAIL ')+n, '' if ok else info); ok or fails.append(n)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':1280,'height':800}); errs=[]; msgs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.on('dialog',lambda d:(msgs.append(d.message),d.accept()))
    def go(h): pg.goto(url+'#'+h); pg.wait_for_timeout(500)
    def form(btn, **v):
        f = pg.locator('form', has=pg.get_by_role('button', name=btn, exact=True))
        for k,x in v.items():
            el=f.locator(f'[name={k}]'); el.select_option(x) if el.evaluate('e=>e.tagName')=='SELECT' else el.fill(x)
        f.get_by_role('button', name=btn, exact=True).click(); pg.wait_for_timeout(400)
    def db(js): return pg.evaluate("(()=>{const d=JSON.parse(localStorage.scanbill_v1);return "+js+"})()")
    go('catalogue'); pg.click('text=Add product')
    pg.locator('.photo-pick input[type=file]').set_input_files(f'{tmp}/p.png'); pg.wait_for_selector('.photo-pick img')
    form('Save product', name='Soap', barcode='111', price='35', cost='25', mrp='40', brand='Acme', category='Care', minStock='3')
    check('product saved', db("d.items['111'].cost")==25)
    pg.reload(); pg.wait_for_selector('.product img')
    check('photo persists after reload, resized', pg.eval_on_selector('.product img','i=>i.naturalWidth')==640)
    pg.click('text=Add product'); form('Save product', name='Other', barcode='111', price='9')
    check('duplicate barcode refused', 'This barcode is already registered.' in msgs and db("d.items['111'].name")=='Soap')
    pg.locator('.page-head input[accept=".csv"]').set_input_files(f'{tmp}/in.csv'); pg.wait_for_timeout(500)
    check('CSV import', 'Imported 1 product(s). Skipped 1.' in pg.inner_text('main'))
    pg.select_option('select[aria-label=Category]','Grocery'); check('category filter', pg.locator('.product').count()==1)
    pg.select_option('select[aria-label=Category]',''); pg.fill('input[aria-label="Search products"]','soap'); check('search', pg.locator('.product').count()==1)
    with pg.expect_download() as d: pg.click('text=Back up photos')
    d.value.save_as(f'{tmp}/ph.json')
    pg.evaluate("indexedDB.deleteDatabase('retail_photos')"); pg.reload(); pg.wait_for_timeout(600)
    pg.locator('input[accept=".json"]').set_input_files(f'{tmp}/ph.json'); pg.wait_for_selector('.product img'); check('photo restore', True)
    pg.screenshot(path=f'{tmp}/cat.png')
    go('inventory'); form('Record', code='111', reason='opening', qty='10'); form('Record', code='111', reason='damaged', qty='1')
    form('Record', code='111', reason='damaged', qty='50'); check('negative stock refused', len(db('d.movements'))==2)
    go('purchases'); form('Add supplier', name='Ravi Traders', phone='9000000000'); sid=db('d.suppliers[0].id')
    form('Save purchase', supplier=sid, code='111', qty='5', cost='26', paid='30'); form('Record payment', supplier=sid, amount='40')
    check('supplier balance', '₹60' in pg.inner_text('main'), pg.inner_text('main'))
    go('billing'); f=pg.query_selector('iframe').content_frame(); f.wait_for_selector('#code')
    f.fill('#code','111'); f.press('#code','Enter'); f.click('[data-act=plus]'); f.click('#payBtn'); f.click('[data-m=cash]'); f.click('#p-ok'); f.click('#sheet [data-act=close]')
    go('inventory'); go('catalogue'); check('stock after sale 10-1+5-2', 'Stock: 12' in pg.inner_text('main'))
    go('rates'); f=pg.query_selector('iframe').content_frame(); f.wait_for_selector('#search'); f.click('[data-act=editItem][data-id="111"]'); f.fill('#m-price','36'); f.click('#mf button.p')
    check('billing edit keeps catalogue fields', db("[d.items['111'].brand,d.items['111'].cost,d.movements.length,d.suppliers.length]")==['Acme',26,3,1])
    go('finance'); form('Add expense', category='Rent', amount='5')
    check('profit: gross 18, net 13', pg.locator('.stat strong').all_inner_texts()==['₹70','₹5','₹18','₹13'], pg.locator('.stat strong').all_inner_texts())
    pg.screenshot(path=f'{tmp}/fin.png', full_page=True)
    pg.set_viewport_size({'width':390,'height':844})
    for h in ['catalogue','inventory','purchases','finance','dashboard']:
        go(h); check('phone fits: '+h, pg.evaluate('document.documentElement.scrollWidth<=390'), pg.evaluate('document.documentElement.scrollWidth'))
    go('catalogue'); pg.wait_for_selector('.product img'); pg.screenshot(path=f'{tmp}/mob.png')
    check('no console errors', not errs, errs); b.close()
print('Screenshots:',tmp); print('FAILED' if fails else 'ALL PASSED'); raise SystemExit(bool(fails))

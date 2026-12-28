from playwright.sync_api import sync_playwright,expect
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(Path('../tmp/chromium').resolve()),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844})
 products=[dict(sku=m,stock=0,mode='preorder' if m=='BESPOKE' else 'made_to_order',price=price) for m,price in zip(['AIR','CORE','PRO','SIGNATURE','BESPOKE'],[69,99,149,249,None])]
 def dash(r):
  r.fulfill(json={'products':products,'orders':[],'customers':[],'stats':{'count':0,'fresh':0,'total':0,'remitted':0},'live':False})
 def stock(r):
  d=r.request.post_data_json
  next(x for x in products if x['sku']==d['sku']).update(d)
  r.fulfill(json={'ok':True})
 p.route('**/admin/api/dashboard',dash)
 p.route('**/admin/api/stock',stock)
 p.goto('http://127.0.0.1:8131/admin/')
 p.locator('[data-tab=products]').click()
 assert p.locator('form[data-sku]').count()==5
 f=p.locator('form[data-sku=AIR]')
 f.locator('input[name=stock]').fill('8')
 f.locator('select[name=mode]').select_option('in_stock')
 f.locator('button').click()
 expect(f.locator('[role=status]')).to_have_text('Salvat.')
 p.locator('#refresh').click()
 assert p.locator('form[data-sku=AIR] select').input_value()=='in_stock'
 assert p.locator('form[data-sku=AIR] input').input_value()=='8'
 assert p.locator('form[data-sku=BESPOKE] select').input_value()=='preorder'
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 print('Admin mobile inventory passed')

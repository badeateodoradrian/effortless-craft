from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=str(Path('../tmp/chromium').resolve()),args=['--no-sandbox'])
 p=b.new_page()
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.route('**/api/catalog',lambda r:r.fulfill(json={'products':[{'sku':m.upper(),'mode':'preorder' if m=='bespoke' else 'made_to_order'} for m in ['air','core','pro','signature','bespoke']]}))
 p.route('**/api/status',lambda r:r.fulfill(json={'live':False}))
 p.route('**/api/locker-config',lambda r:r.fulfill(json={'enabled':False}))
 p.set_default_timeout(3500)
 for w in [320,390,1440]:
  p.set_viewport_size(dict(width=w,height=900))
  for lang in ['ro','en']:
   for model in ['air','core','pro','signature','bespoke']:
    p.goto('http://127.0.0.1:8131/#/'+lang+'/'+model)
    p.wait_for_selector('.configurator')
    assert p.locator('header .brand-logo').count()==1
    assert p.locator('input[name=hardware]').count()==3
    assert p.locator('input[name=construction]').count()==(2 if model in ['air','core'] else 0 if model=='bespoke' else 1)
    if model in ['air','core']:
     assert p.locator('input[name=construction][value=FLEX]').count()==1
     p.locator('input[name=construction][value=RIGID]').check()
     assert p.locator('.variant-illustration.rigid').count()==1
     p.locator('input[name=construction][value=FLEX]').check()
     assert p.locator('.variant-illustration.flex').count()==1
    elif model in ['pro','signature']:
     assert p.locator('input[name=construction][value=RIGID]:checked').count()==1
    assert p.locator('input[name=technology]').count()==(2 if model in ['pro','signature'] else 0)
    assert p.locator('input[name=finish]').count()==(0 if model=='bespoke' else 3)
    p.locator('input[name=hardware][value=BRONZE]').check()
    assert p.locator('.variant-illustration.bronze').count()==1
    if model!='bespoke':
     p.locator('input[name=finish][value=GRANITE]').check()
     assert p.locator('.variant-illustration.granite').count()==1
    if model in ['pro','signature']:
     p.locator('input[name=technology][value=RFID]').check()
     assert p.locator('input[name=technology]:checked').count()==1
    if model=='signature':
     p.locator('input[name=custom-option][value=EDGE]').check()
     p.locator('input[name=custom-option][value=CUTOUT]').check()
     assert p.locator('input[name=custom-option]:disabled').count()==5
    assert p.locator('input[data-custom-detail]').count()==0
    if model=='bespoke':
     p.locator('input[name=custom-option][value=LOGO]').check()
     p.locator('button[data-action=quote]').click()
     assert p.locator('dialog textarea').count()==0
     assert 'LOGO' in p.locator('.checkout-config').inner_text()
     p.locator('button[data-action=close]').click()
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),(w,lang,model)
    if w==390 and lang=='ro' and model=='signature':
     p.screenshot(path='../config-signature.png',full_page=True)
 for lang in ['ro','en']:
  p.goto('http://127.0.0.1:8131/#/'+lang+'/signature')
  p.reload()
  p.locator('input[name=custom-option][value=COLOUR]').check()
  p.locator('button[data-action=add]').click()
  assert p.locator('dialog').is_visible()
  assert 'COLOUR' in p.locator('.cart-config').inner_text()
  p.locator('button[data-action=close]').click()
  p.locator('input[name=hardware][value=NICKEL]').check()
  p.locator('button[data-action=add]').click()
  assert p.locator('.configured-row').count()>=2
  p.locator('button[data-action=checkout]').click()
  assert p.locator('dialog .cta').is_disabled()
  p.locator('button[data-action=close]').click()
  p.evaluate('sessionStorage.clear()')
  p.reload()
 assert not errors,errors
 print('Configurator mobile and desktop RO/EN, images, variants and checkout passed.')

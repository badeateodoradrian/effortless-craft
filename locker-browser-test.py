# Local-only Playwright test. Start local.mjs with DEMO_ONLY=1 and TEST_LOCKER_* test values.
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import os
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or str(Path('../tmp/chromium').resolve()), args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':390,'height':844}, is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror', lambda e: errors.append(str(e)))
    # Deliberately fake the SDK only in the local test; no third-party service or real locker is used.
    p.route('https://cdn.sameday.ro/locker-plugin/lockerpluginsdk.js',lambda route:route.fulfill(content_type='application/javascript',body='''window.LockerPlugin={init(opts){if(opts.countryCode!=="RO"||opts.filters[1].showPudos!==false)throw Error("options")},getInstance(){return {subscribe(fn){this.fn=fn},subscribeToPluginClosed(fn){this.closed=fn},open(){const b=document.createElement("button");b.textContent="TEST LOCKER";b.onclick=()=>this.fn({lockerId:12345,oohType:0,name:"Test easybox",address:"Test address",county:"Test county",city:"Test city"});document.body.append(b)},close(){this.closed()}}}}'''))
    for lang,order,checkout,picker in [('ro','Comandă','Finalizează comanda','Alege de pe hartă'),('en','Order now','Checkout','Select on map')]:
        p.goto(f'http://127.0.0.1:8787/#/{lang}/air')
        p.get_by_role('button',name=order,exact=True).click()
        p.get_by_role('button',name=checkout,exact=True).click()
        p.get_by_role('button',name=picker).click()
        p.frame_locator('iframe').get_by_role('button',name='TEST LOCKER').click(timeout=15000)
        expect(p.locator('[name=locker]')).to_have_value('Test easybox')
        assert p.locator('[name=city]').input_value()=='Test city'
        assert '12345' in p.locator('#lockerStatus').inner_text()
        assert p.locator('iframe').count()==0
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        p.locator('[name=locker]').fill('Another locker')
        assert '12345' not in p.locator('#lockerStatus').inner_text()
        p.locator('[name=customer]').fill('Test Client')
        p.locator('[name=email]').fill('test@example.test')
        p.locator('[name=phone]').fill('0722000000')
        p.get_by_role('button',name='Testează formularul' if lang=='ro' else 'Test form').click()
        p.get_by_role('heading',name='Test finalizat' if lang=='ro' else 'Test complete').wait_for()
        print('Mobile checkout mock SDK passed',lang)
    assert not errors,errors
    browser.close()

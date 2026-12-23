from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or str(Path('../tmp/chromium').resolve()),args=['--no-sandbox'])
    for lang,order,checkout,picker in [('ro','Comandă','Finalizează comanda','Alege de pe hartă'),('en','Order now','Checkout','Select on map')]:
        p=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        p.route('https://widget.packeta.com/v6/www/js/library.js',lambda route:route.fulfill(content_type='application/javascript',body="""window.Packeta={Widget:{pick(key,cb,opts,host){if(!opts.country.includes('ro')||!opts.country.includes('pl'))throw Error('countries');const b=document.createElement('button');b.textContent='TEST PICKUP';b.onclick=()=>cb({name:'Test point',country:'pl',city:'Warsaw',street:'Test street',zip:'01-234',carrierId:'3060',carrierPickupPointId:'ABC123',pickupPointType:'external'});host.append(b)},close(){}}}"""))
        p.goto(f'http://127.0.0.1:8787/#/{lang}/air')
        p.get_by_role('button',name=order,exact=True).click()
        p.get_by_role('button',name=checkout,exact=True).click()
        p.get_by_role('button',name=picker).click()
        p.get_by_role('button',name='TEST PICKUP').click()
        expect(p.locator('#lockerStatus')).to_contain_text('ABC123')
        expect(p.locator('#lockerStatus')).to_contain_text('PL')
        assert p.locator('.locker-overlay').count()==0
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert p.locator('form button.cta').is_disabled()
        p.close()
        print('Mobile checkout mock Packeta passed',lang)
    browser.close()

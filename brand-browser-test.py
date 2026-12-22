# Local-only visual and image loading checks. Run with local.mjs listening on 8787.
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import os
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or str(Path('../tmp/chromium').resolve()), args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':390,'height':844})
    def loaded(locator):
        expect(locator).to_be_visible()
        assert locator.evaluate('(i) => i.complete && i.naturalWidth===960 && i.naturalHeight===657')
    for w in [320,390,1440]:
        p.set_viewport_size({'width':w,'height':844})
        p.goto('http://127.0.0.1:8787/#/ro/air')
        p.locator('header img.brand-logo').evaluate('(i) => i.decode()')
        loaded(p.locator('header img.brand-logo'))
        loaded(p.locator('footer img.brand-logo'))
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        p.get_by_role('button',name='Comandă',exact=True).click()
        loaded(p.locator('dialog img.brand-logo'))
        p.get_by_role('button',name='Finalizează comanda',exact=True).click()
        loaded(p.locator('dialog img.brand-logo'))
        assert p.locator('link[rel=apple-touch-icon]').get_attribute('href')=='/brand/icon-180.png'
        assert p.request.get('http://127.0.0.1:8787/brand/icon-180.png').ok
        p.get_by_role('button',name='Închide').click()
        print('Shop logo passed',w)
    def serve_admin(route):
        path=route.request.url.split('/admin/',1)[1]
        if path in ['', 'admin.css','admin.js']:
            file=Path('public/admin')/(path or 'index.html')
            route.fulfill(path=file,content_type={'':'text/html','admin.css':'text/css','admin.js':'application/javascript'}[path])
        elif path=='api/dashboard':
            route.fulfill(status=401,json={'error':'auth'})
        else: route.abort()
    p.route('http://127.0.0.1:8787/admin/**',serve_admin)
    p.set_viewport_size({'width':390,'height':844})
    p.goto('http://127.0.0.1:8787/admin/')
    p.locator('.admin-logo').evaluate('(i) => i.decode()')
    loaded(p.locator('.admin-logo'))
    expect(p.get_by_label('Parolă de administrator')).to_be_visible()
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    print('Admin login logo passed')
    browser.close()

"""Check the actual static site at phone and desktop widths."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def game(page):
    get = page.locator
    page.set_default_timeout(6500)
    get('#game').wait_for()
    assert 'shelf=play' in page.url
    assert get('#choices').is_visible() and get('#answer').is_hidden()
    assert get('#shelves button').count() == 6
    assert get('#shelves use').first.get_attribute('href') == './goods.svg#usb-chargers'
    assert '50 samples' in get('#question').inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    get('#choices').get_by_role('button', name='17', exact=True).press('Enter')
    assert '17 of 50' in get('#verdict').inner_text()
    assert '4 recalled' in get('#takeaway').inner_text()
    assert get('#inspect button.r').count() == 17
    assert get('#inspect button.a').count() == 1
    assert get('#inspect button.n').count() == 32
    assert get('#evidence').get_attribute('href').endswith('2023-2024-usb-chargers.html')
    assert page.url.endswith('#project=21&shelf=reveal')
    get('#inspect button.a').click()
    assert 'Power 7' in get('#sample').inner_text()
    assert 'US2018' in get('#sample').inner_text()
    assert 'row=39' in page.url
    get('#inspect button.a').press('ArrowLeft')
    assert get('#position').inner_text() == '38 / 50'
    get('#nextSample').click()
    page.reload()
    get('#answer').wait_for()
    assert '17 of 50' in get('#verdict').inner_text()
    assert 'You got it' not in get('#verdict').inner_text()
    assert 'Power 7' in get('#sample').inner_text()
    get('#breakdown button.a').click()
    assert '1 result' in get('#total').inner_text()
    assert 'Power 7' in get('#cards').inner_text()
    get('#backToShelf').click()
    assert 'Power 7' in get('#sample').inner_text()
    get('#next').click()
    assert get('#round').inner_text() == 'Kettles'
    get('#choices button').last.click()
    assert 'You picked' in get('#verdict').inner_text()
    assert '0 of 27' in get('#verdict').inner_text()
    assert get('#inspect button.n').count() == 27
    assert get('#breakdown button.r').count() == 0
    for name, total in [('High chairs', '5 of 27'), ('Plush toys', '9 of 25'),
                        ('Pacifiers', '0 of 18'), ('Children’s jewellery', '3 of 38')]:
        get('#next').click()
        assert get('#round').inner_text() == name
        get('#skipGuess').click()
        assert total in get('#verdict').inner_text()
        assert get('#takeaway').is_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert '6 of 6' in get('#progress').inner_text()
    get('#next').click()
    assert '0 of 6' in get('#progress').inner_text()
    get('#shelves button').nth(3).click()
    assert 'Plush toys' in get('#round').inner_text()
    get('#searchMode').click()
    assert '1 result' in get('#total').inner_text() and 'Power 7' in get('#cards').inner_text()
    get('#reset').click()
    assert '1,142 results' in get('#total').inner_text()
    get('#quick button').first.click()



def exercise(page):
    get = page.locator
    page.set_default_timeout(6500)
    get('#app').wait_for()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.screenshot(path=ROOT / 'browser-checks' / f"{page.viewport_size['width']}.png")
    game(page)
    assert get('#dots span').count() == 50
    get('#actions button.r').click()
    assert '17 results' in get('#total').inner_text()
    page.reload()
    get('#app').wait_for()
    assert get('#cards .card.r').count() == 12
    get('#find').fill('US2018')
    assert 'Power 7' in get('#cards').inner_text()
    assert 'recalls-rappels.canada.ca' in get('#cards a').first.get_attribute('href')
    get('#find').fill('zznonexistent')
    assert 'No matching sample' in get('#cards').inner_text()
    get('#reset').click()
    assert '1,142 results' in get('#total').inner_text()
    get('#quick button').nth(1).click()
    assert 'kettle' in get('#title').inner_text().lower()
    previous = page.url
    get('#how').click()
    assert get('#method').evaluate("d => d.open")
    assert page.url == previous
    page.evaluate("location.hash = 'project=21&shelf=reveal&row=39'")
    get('#sample').wait_for()
    assert 'Power 7' in get('#sample').inner_text()
    page.evaluate("location.hash = 'project=21&q=&action=r'")
    get('#explorer').wait_for()
    assert '17 results' in get('#total').inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")


def main():
    (ROOT / 'browser-checks').mkdir(exist_ok=True)
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'dist'))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pl:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pl.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            for width in (320, 390, 1280):
                errors = []
                page = browser.new_page(viewport={'width': width, 'height': 850})
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body=''))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                exercise(page)
                assert not errors, errors
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()

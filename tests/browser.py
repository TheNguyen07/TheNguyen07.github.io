"""Optional guest smoke test. Run on a *local* production preview, not a signed-in site."""
import asyncio
import os
from urllib.parse import parse_qs, urlparse
from playwright.async_api import async_playwright


async def check():
    async with async_playwright() as toolkit:
        browser = await toolkit.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width, height in [(1366, 850), (390, 844)]:
            page = await browser.new_page(viewport={'width': width, 'height': height}, reduced_motion='reduce')
            page.set_default_timeout(8000)
            errors = []
            async def capture(stage):
                if os.getenv('ATLAS_SCREENSHOTS'):
                    await page.screenshot(path=f'../qa/{stage}{width}.png')
            page.on('pageerror', lambda exc: errors.append(str(exc)))
            # No external services needed to run these checks.
            await page.route('https://**/*', lambda route: route.abort())
            await page.goto('http://127.0.0.1:4173/', wait_until='domcontentloaded')
            await page.locator('a.brand').click()
            assert not await page.locator('.hero').count()
            await page.locator('a.brand').click()
            await page.locator('.hero').wait_for()
            if width < 1321:
                await page.locator('.nav-toggle').click()
            await page.locator('a[href="#/explorer"]').click()
            await page.locator('.nation').first.wait_for()

            async def click(label):
                await page.get_by_role('button', name=label, exact=True).first.click()

            await click('Bookmark topic')
            if width < 781:
                await click('Expand topic panel')
                await click('Shrink topic panel')
            await click('Graph')
            await page.locator('.cy canvas').first.wait_for()
            assert int(await page.locator('.graph').get_attribute('data-nodes')) >= 6
            density = page.get_by_label('Graph density')
            assert await density.input_value() == 'Expanded'
            graph = page.locator('.graph')
            async def total():
                return int(await graph.get_attribute('data-nodes'))
            initial = await total()
            assert initial > 13
            await capture('mind')
            await density.select_option('Simple')
            assert await total() <= 13
            await density.select_option('Detailed')
            assert initial < await total() <= 85
            await density.select_option('Explorer')
            assert await total() > initial
            await click('Fit graph')
            await density.select_option('Expanded')
            await page.locator('.branch-list summary').click()
            await page.locator('.branch-list input').check()
            await page.locator('.branch-list button').filter(has_text='Japan · fought in · Pacific War').first.click()
            await click('Pin')
            assert await graph.get_attribute('data-pins') == '1'
            await capture('pinned')
            await click('Collapse')
            assert await total() < initial
            await click('Expand')
            await page.wait_for_function("document.querySelector('.graph').dataset.nodes >= " + str(initial))
            await click('Close node controls')
            await density.select_option('Simple')
            assert await graph.get_attribute('data-pins') == '1'
            await density.select_option('Expanded')
            await page.locator('.branch-list summary').click()
            await page.locator('.branch-list input').uncheck()
            await page.locator('.branch-list button').filter(has_text='Japan · fought in · Pacific War').first.click()
            await click('Unpin')
            await click('Close node controls')
            await page.locator('.branch-list summary').click()
            await page.locator('.branch-list .sub').first.wait_for()
            await page.locator('.branch-list summary').click()
            await click('Categories')
            await page.locator('.layer-menu').get_by_text('People', exact=True).click()
            await click('Full screen')
            await click('Exit full screen')
            await capture('graph')
            await click('Map')
            await capture('start')
            async def select_year(value,era='CE'):
                await page.get_by_label('Era',exact=True).select_option(label=era)
                await page.get_by_label('Year',exact=True).fill(str(value))
                await click('Go')
            await page.get_by_label('Search any topic').fill('Germany in 1942')
            await page.get_by_label('Search any topic').press('Enter')
            await page.locator('.campaign h2').get_by_text('The drive to Stalingrad').wait_for()
            await page.locator('.historic').get_by_text('Germany',exact=True).first.wait_for()
            await capture('germany')
            await page.locator('.historic').get_by_text('Germany',exact=True).first.click()
            assert 'World War II' in await page.locator('.campaign').inner_text()
            await click('Layers')
            await click('Pin border for comparison')
            await click('Previous year')
            await page.locator('.campaign h2').get_by_text('The Eastern Front').wait_for()
            assert '1942 CE' in await page.locator('.pin-outline').inner_text()
            await click('Remove pinned border')
            await click('Next year')
            await page.locator('.campaign-links button').filter(has_text='Adolf Hitler').click()
            await click('Back to Germany · 1942 CE')
            await click('Graph')
            await density.select_option('Explorer')
            await page.wait_for_function("document.querySelector('.graph').dataset.nodes >= 150")
            await click('Fit graph')
            await capture('large')
            await click('Map')
            await page.get_by_label('Search any topic').fill('Rome 218 BCE')
            await page.get_by_label('Search any topic').press('Enter')
            await page.get_by_label('Campaign milestone').select_option('-216')
            assert 'Cannae' in await page.locator('.campaign h2').inner_text()
            await page.get_by_label('Search any topic').fill('Holy Roman Empire 1618')
            await page.get_by_label('Search any topic').press('Enter')
            assert 'Thirty Years' in await page.locator('.campaign').inner_text()
            await page.get_by_label('Campaign milestone').select_option('1648')
            assert 'Westphalia' in await page.locator('.campaign h2').inner_text()
            await capture('westphalia')
            await page.reload(wait_until='domcontentloaded')
            await select_year(1401)
            await page.get_by_text('Reference only · 1400 CE').wait_for()
            await page.locator('.historic').first.wait_for()
            assert not await page.get_by_text('Exact year only').count()
            assert not await page.get_by_role('button',name='Wars',exact=True).count()
            await select_year(4000,'BCE')
            await page.get_by_text('No mapped borders').wait_for()
            await select_year(1,'BCE')
            await click('Next year')
            assert await page.get_by_label('Era',exact=True).input_value()=='1'
            await page.get_by_label('Search any topic').fill('France 1789')
            await page.get_by_label('Search any topic').press('Enter')
            await page.locator('.year-context').get_by_text('French Revolution begins').wait_for()
            await page.get_by_label('Map year').press('ArrowRight')
            await page.locator('.year-context').get_by_text('Nearby record · 1789 CE').wait_for()
            await capture('france')
            await page.get_by_label('Search any topic').fill('1942')
            await page.get_by_label('Search any topic').press('Enter')
            await page.get_by_text('Germany · World War II',exact=False).first.click()
            await page.locator('.campaign h2').get_by_text('The drive to Stalingrad').wait_for()
            # Year redirects must use the decade title for content, including retries.
            attempts = []
            async def wiki_fixture(route):
                params = parse_qs(urlparse(route.request.url).query)
                title = params.get('page', [''])[0]
                if title == '733 BC' and params.get('prop') == ['tocdata']:
                    result = {'title': '730s BC', 'tocdata': {'sections': [
                        {'hLevel': 2, 'index': '1', 'anchor': 'Events_and_trends', 'line': 'Events and trends'}]}}
                elif title == '730s BC' and params.get('section') == ['1']:
                    attempts.append(title)
                    if len(attempts) == 1:
                        return await route.abort()
                    result = {'title': title, 'text': '<ul><li>739 BC—Hiram II succeeds Ithobaal II.</li>'
                              '<li>733 BC—King <a href="/wiki/Tiglath-Pileser_III">Tiglath-Pileser III</a> of Assyria</li></ul>'}
                else:
                    return await route.abort()
                await route.fulfill(json={'parse': result}, headers={'Access-Control-Allow-Origin': '*'})
            await page.route('**/w/api.php**', wiki_fixture)
            await page.get_by_label('Search any topic').fill('733 BCE')
            await page.get_by_label('Search any topic').press('Enter')
            await click('Retry section')
            await click('Tiglath-Pileser III')
            assert '733 BC' in await page.locator('.section h3').first.inner_text()
            await click('View connection')
            await page.locator('.cy canvas').first.wait_for()
            await capture('linked')
            if width < 781:
                await click('Open topic panel')
            await page.locator('.resume').click()
            await page.locator('.section .term').first.wait_for()
            await page.unroute('**/w/api.php**', wiki_fixture)
            await page.reload(wait_until='domcontentloaded')
            await select_year(1944)
            await page.locator('.historic').first.wait_for()
            await capture('annual')
            await page.get_by_label('Timeline scale').select_option('100')
            await click('Play timeline')
            await page.wait_for_function("document.querySelector('.year-row input').value==='1945'")
            await click('Pause timeline')
            await click('Previous year')
            await page.locator('.year-read').click()
            await page.get_by_text('Nearby chapters').wait_for()
            assert await page.locator('.chronology').evaluate('el=>el.scrollWidth<=el.clientWidth')

            await click('World history')
            await page.get_by_text('Second World War begins in Europe',exact=True).last.wait_for()
            await page.locator('.story summary').click()
            await capture('story')
            await page.locator('.story .connection').first.click()
            await page.locator('.resume').click()
            assert await page.get_by_label('Year',exact=True).input_value()=='1944'
            await click('Next chapter')
            assert await page.get_by_label('Year',exact=True).input_value()=='1945'
            await page.get_by_label('Reading path').select_option('Japan')
            await click('Next chapter')
            assert await page.get_by_label('Year',exact=True).input_value()=='710'
            await click('Today')
            await page.reload(wait_until='domcontentloaded')
            await click('Quiz me')
            await click('Typed answers')
            await click('Start round')
            await page.get_by_label('Your answer').fill('incorrect')
            await click('Check')
            await page.locator('.feedback').wait_for()
            await click('End round')
            await click('Multiple choice')
            await click('Start round')
            for i in range(5):
                await page.locator('.options button').first.click()
                await click('Next question' if i < 4 else 'See results')
            await click('View dashboard')
            await click('Mistakes')
            await page.get_by_text('Practice unresolved mistakes').wait_for()
            await page.reload(wait_until='domcontentloaded')
            await click('Dashboard')
            assert '6 / 5' in await page.locator('.dashboard').inner_text()
            assert await page.locator('.at-page').evaluate('el=>el.scrollWidth<=el.clientWidth')
            await click('Settings')
            async with page.expect_download() as download:
                await click('Export progress')
            assert 'incorrect' in (await (await download.value).path()).read_text()
            await click('Reset progress')
            await click('Confirm reset')
            assert '0 / 5' in await page.locator('.dashboard').inner_text()
            await page.locator('.at-logo').click()
            await page.locator('.hero').wait_for()
            assert not errors, errors
            print('Passed', width, height)
            await page.close()
        await browser.close()


if __name__ == '__main__':
    asyncio.run(check())

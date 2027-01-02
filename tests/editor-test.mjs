import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { chromium, firefox, webkit } from 'playwright-core';

const server = fork('tests/editor-server.mjs', { env: {...process.env, EDITOR_PORT:'0'} });
const browsers = [];
const button = (page, name) => page.getByRole('button', {name, exact:true});
const change = (page, i) => page.locator('.backing__keys button').filter({hasText:'Change'}).nth(i).click();
async function edit(page, i, href) {
    await change(page, i);
    await page.locator('[name=href]').fill(href);
    await button(page, 'Done').click();
}
async function publish(page) {
    await button(page, 'Publish').click();
    await page.locator('.toast__spin').waitFor();
    await page.getByText('Saved. You can close this tab.').waitFor();
}
async function live(page) {
    await page.locator('.toast').getByText(/: live$/).waitFor({timeout:20000});
    await page.locator('.toast__mark:not(.toast__spin)').waitFor();
    return page.locator('.toast__link').getAttribute('href');
}
const first = 'https://first.example.test/';
const second = 'https://second.example.test/';
async function collaboration(alex, sam, origin) {
    const list = async () => (await (await fetch(origin+'/rest/v1/pages?id=eq.sponsors')).json())[0];
    await edit(alex, 0, first);
    await edit(sam, 1, second);
    await publish(alex);
    const start = Date.now();
    await button(alex,'Minimize').click();
    await alex.locator('.toast.is-small').waitFor();
    await button(alex,'Expand').click();
    assert.equal(await live(alex), 'sponsors.html');
    console.log('PASS sponsor publish, minimize, expand, live check and link');
    await sam.getByText(/Alex just published changes/).waitFor({timeout:32000});
    console.log('PASS heads-up after', (Date.now()-start)/1000, 'seconds');
    await publish(sam);
    const merged = await list();
    assert.deepEqual(merged.content.first.map(s => s.href), [first,second]);
    assert.equal(merged.version, 3);
    await live(sam);
    const publicPage = await sam.context().newPage();
    await publicPage.goto(origin+'/sponsors.html');
    for (const href of [first,second]) await publicPage.locator('a[href="'+href+'"]').first().waitFor({state:'attached'});
    console.log('PASS both edits in database and public build');
    await alex.reload();
    await edit(alex,0,'https://alex.example.test/');
    await edit(sam,0,'https://sam.example.test/');
    await alex.route('**/actions/runs/*/jobs', route => route.fulfill({
        json:{jobs:[{conclusion:'failure',steps:[]}]},
    }));
    await publish(alex);
    await button(sam,'Publish').click();
    await sam.locator('dialog.clash').waitFor();
    await button(sam,'Cancel').click();
    await change(sam,0);
    assert.equal(await sam.locator('[name=href]').inputValue(),'https://sam.example.test/');
    assert.equal((await list()).content.first[0].href,'https://alex.example.test/');
    console.log('PASS conflict and Cancel preserve both saved and unsaved values');
    await alex.getByText('Sponsors: published, but not live',{exact:true}).waitFor({timeout:15000});
    await alex.unroute('**/actions/runs/*/jobs');
    console.log('PASS simulated deploy failure after save');
    await alex.goto(origin+'/admin.html?page=software');
    const blurb = 'Local software publish test.';
    await alex.frameLocator('iframe').locator('[data-edit=blurb]').fill(blurb);
    await publish(alex);
    await publicPage.goto(new URL(await live(alex), origin).href);
    await publicPage.getByText(blurb,{exact:true}).first().waitFor();
    const versions = await (await fetch(origin+'/published.json')).json();
    const pages = await (await fetch(origin+'/rest/v1/pages')).json();
    assert.deepEqual(versions,Object.fromEntries(pages.map(p => [p.id,p.version])));
    console.log('PASS subteam publish and all', pages.length, 'page versions');
}

async function drag(page, engine) {
    const list = page.locator('.backing');
    const grip = page.locator('.grip').first();
    const start = await grip.boundingBox();
    const box = await list.boundingBox();
    const x = start.x + start.width/2;
    const y = start.y + start.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x,box.y+box.height-5,{steps:12});
    await list.evaluate(el=>new Promise((resolve,reject)=>{
        const start = performance.now();
        function check() {
            if (el.scrollTop + el.clientHeight >= el.scrollHeight-1) resolve();
            else if (performance.now()-start>18000) reject(Error('Auto-scroll stalled at '+el.scrollTop));
            else requestAnimationFrame(check);
        }
        check();
    }));
    await page.mouse.up();
    const last = page.locator('[data-row^="third."] .backing__words p:first-child').last();
    assert.equal(await last.textContent(), 'Rivian');
    console.log('PASS',engine.name(),'drag from Largest to bottom of Small');
}
async function touch(page) {
    const cdp = await page.context().newCDPSession(page);
    async function swipe(locator, delta) {
        const box = await locator.boundingBox();
        const x = box.x + box.width/2;
        const y = box.y + box.height/2;
        const send = (type, by) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints:type==='touchEnd'?[]:[{x,y:y+by}]});
        await send('touchStart',0);
        for (let i=1;i<=10;i++) await send('touchMove',delta*i/10);
        await send('touchEnd',0);
    }
    const grips = page.locator('.grip');
    const delta = (await grips.nth(1).boundingBox()).y - (await grips.first().boundingBox()).y;
    await swipe(grips.first(),delta);
    await page.locator('[data-row="first.1"]').getByText('Rivian',{exact:true}).waitFor();
    await swipe(page.locator('[data-row="first.1"] .logo'),-100);
    await page.waitForFunction(()=>document.querySelector('.backing').scrollTop>0);
    assert.match(await grips.first().getAttribute('aria-label'),/Northrop/);
    console.log('PASS emulated grip drag and scrolling over logo');
}

try {
    const [origin] = await Promise.race([once(server,'message'), once(server,'exit').then(()=>{throw Error('Server exited')})]);
    async function open(engine, user, width, touch=false) {
        const browser = await engine.launch(engine === chromium ? {channel:'chrome'} : {});
        browsers.push(browser);
        const context = await browser.newContext({viewport:{width,height:850}, hasTouch:touch});
        context.setDefaultTimeout(8000);
        const page = await context.newPage();
        page.on('pageerror', e=>console.error(e.message));
        await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
        await page.goto(origin+'/admin.html?page=sponsors&as='+user);

        await page.locator('.grip').first().waitFor();
        return page;
    }
    for (const engine of [firefox,webkit]) {
        await drag(await open(engine,'alex',engine===firefox?1440:1024),engine);
    }
    const alex = await open(chromium,'alex',375,true);
    const sam = await open(chromium,'sam',1440);
    await touch(alex);
    await alex.reload();
    await collaboration(alex,sam,origin);
} finally {
    await Promise.all(browsers.map(browser=>browser.close()));
    server.kill();
}

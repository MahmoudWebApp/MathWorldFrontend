const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(path.join(process.env.PLAYWRIGHT_HOME, 'node_modules/playwright'));
const root = path.resolve('static-site');
const origin = 'https://mathsuper.com';
const pages = ['', 'about/', 'contact/', 'privacy/', 'stages/', 'stages/1/', 'stages/2/', 'stages/3/', 'stages/4/'];
const key = 'mathsuper-static-marketing-v1';
const realConfig = "enabled: false, reviewed: false, measurementId: ''";
const fakeConfig = "enabled: true, reviewed: true, measurementId: 'G-TEST123'";
const mime = { '.html':'text/html; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.xml':'application/xml', '.txt':'text/plain' };

async function fixture(browser, options={}) {
  const { enabled=false, width=320, colorScheme='light', initialChoice, gpc=false } = options;
  const context = await browser.newContext({ viewport:{width,height:900}, colorScheme, serviceWorkers:'block' });
  let vendorRequests = 0;
  const unintended = [];
  if (initialChoice || gpc) await context.addInitScript(({key,initialChoice,gpc})=>{
    if (initialChoice && location.origin==='https://mathsuper.com' && !sessionStorage.getItem(key)) sessionStorage.setItem(key,initialChoice);
    if (gpc) Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true});
  },{key,initialChoice,gpc});
  // Every request is fulfilled from the checkout or aborted; even the synthetic Google tag never reaches the network.
  await context.route('**/*', async route=>{
    const url = new URL(route.request().url());
    if (url.origin === 'https://www.googletagmanager.com' && url.pathname === '/gtag/js' &&
        url.searchParams.get('id') === 'G-TEST123') {
      vendorRequests++;
      return route.fulfill({ status:200, contentType:'application/javascript', body:'window.__mi003MockTagLoaded = true;' });
    }
    if (url.origin !== origin) {
      unintended.push(url.origin+url.pathname);
      return route.abort();
    }
    let file = path.resolve(root, '.'+url.pathname);
    if (!file.startsWith(root+path.sep) && file!==root) return route.abort();
    if (url.pathname.endsWith('/')) file = path.join(file,'index.html');
    try {
      let body = await fs.readFile(file);
      if (enabled && file===path.join(root,'assets/site.js')) {
        const input=body.toString('utf8');
        assert.ok(input.includes(realConfig),'Fixture must never alter real checked-in switches');
        body=Buffer.from(input.replace(realConfig,fakeConfig));
      }
      return route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body});
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'EISDIR') throw error;
      return route.fulfill({status:404,body:'Fixture page not found'});
    }
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  return {context,page,errors,unintended,count:()=>vendorRequests};
}

async function assertFooter(page, locale, route, width, theme) {
  const response=await page.goto(origin+route,{waitUntil:'load'});
  assert.equal(response.status(),200,route);
  await page.waitForFunction(()=>document.querySelector('.footer-social use')?.getBBox().width>0);
  assert.equal(await page.locator('html').getAttribute('dir'),locale==='ar'?'rtl':'ltr');
  assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
  const links=await page.locator('.footer-social a').evaluateAll(elements=>elements.map(a=>{
    const r=a.getBoundingClientRect();
    const b=a.querySelector('use')?.getBBox();
    return {href:a.href,label:a.getAttribute('aria-label'),target:a.target,rel:a.rel,
      valid:r.width>=43.5&&r.height>=43.5&&r.left>=-.5&&r.right<=innerWidth+.5,
      icon:!!b&&b.width>0&&b.height>0};
  }));
  assert.equal(links.length,13,route);
  assert.equal(new Set(links.map(a=>a.href)).size,13,route);
  assert.ok(links.every(a=>a.label&&a.target==='_blank'&&a.rel.includes('noopener')&&a.rel.includes('noreferrer')&&a.valid&&a.icon),JSON.stringify({route,width,theme,links}));
  assert.equal(await page.locator('.footer a[href*="profile.php?id=61597326813880"]').count(),0);
  assert.equal(await page.locator('.footer .social-links').count(),0,'Obsolete injected footer links');
  assert.equal(await page.locator('.marketing-privacy').count(),0,'Real checked-in analytics switches must hide the pilot');
  assert.equal(await page.evaluate(()=>typeof window.gtag),'undefined');
}

async function assertPreferenceFits(page) {
 const result=await page.locator('.marketing-privacy button:visible').evaluateAll(buttons=>buttons.map(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=-.5&&r.right<=innerWidth+.5;}));
 assert.ok(result.length&&result.every(Boolean),'Consent buttons must fit viewport and meet touch target');
}

(async()=>{
 const browser=await chromium.launch({headless:true});
 let combinations=0;
 try {
   for (const width of [320,768,1440]) for (const colorScheme of ['light','dark']) {
     const f=await fixture(browser,{width,colorScheme});
     try {
       for(const locale of ['ar','en']) for(const slug of pages){
         await assertFooter(f.page,locale,'/'+locale+'/'+slug,width,colorScheme);
         combinations++;
       }
       assert.equal(f.count(),0);assert.deepEqual(f.errors,[]);assert.deepEqual(f.unintended,[]);
     } finally { await f.context.close(); }
   }
   console.log('PASS '+combinations+' static page/viewport/theme combinations: exactly 13 rendered footer SVG links, no stale links or Google tag');
   for(const locale of ['ar','en']) {
     const f=await fixture(browser,{enabled:true,width:320});
     try {
       const page=f.page;
       await page.goto(origin+'/'+locale+'/',{waitUntil:'load'});
       await assertPreferenceFits(page);
       const buttons=page.locator('.marketing-privacy button');
       assert.equal(await buttons.count(),2);assert.equal(f.count(),0);
       await buttons.nth(1).click();assert.equal(f.count(),0);
       await buttons.nth(0).click();
       await page.waitForFunction(()=>window.__mi003MockTagLoaded===true);
       assert.equal(f.count(),1);
       const data=await page.evaluate(()=>Array.from(window.dataLayer,x=>Array.from(x)));
       assert.equal(data[0][2].analytics_storage,'denied');
       assert.equal(data[1][2].analytics_storage,'granted');
       assert.equal(data[1][2].ad_storage,'denied');
       assert.equal(data[3][2].allow_google_signals,false);
       assert.equal(data[3][2].send_page_view,false);
       assert.equal(data[4][1],'page_view');assert.equal(data[4][2].page_location,origin+'/'+locale);
       // Create only fake pilot and unrelated cookies to exercise actual browser withdrawal.
       await page.evaluate(()=>{document.cookie='ms_public_ga=fixture; Path=/; Secure';document.cookie='ms_essential_fixture=keep; Path=/; Secure';});
       await Promise.all([page.waitForNavigation({waitUntil:'load'}),buttons.nth(1).click()]);
       assert.equal(f.count(),1);
       assert.equal(await page.evaluate(key=>sessionStorage.getItem(key),key),'denied');
       assert.equal(await page.evaluate(()=>document.cookie.includes('ms_public_ga=')),false);
       assert.equal(await page.evaluate(()=>document.cookie.includes('ms_essential_fixture=keep')),true);
       assert.equal(await page.evaluate(()=>window['ga-disable-G-TEST123']),true);
       assert.deepEqual(f.errors,[]);assert.deepEqual(f.unintended,[]);
     } finally { await f.context.close(); }
   }
   for(const [suffix,opts] of [
     ['/en/?q=fixture',{}],['/en/stages/1/',{}],['/en/privacy/',{}],['/en/',{gpc:true}]
   ]){
     const f=await fixture(browser,{enabled:true,initialChoice:'adult-opt-in',...opts});
     try { await f.page.goto(origin+suffix,{waitUntil:'load'}); assert.equal(f.count(),0,suffix); assert.deepEqual(f.errors,[]); }
     finally { await f.context.close(); }
   }
   console.log('PASS AR/EN real browser opt-in, denial, withdrawal, pilot-cookie removal, query/private/GPC guards with mocked tag');
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});

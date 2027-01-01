const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(path.join(process.env.PLAYWRIGHT_HOME, 'node_modules/playwright'));
const root = path.resolve('static-next/out');
const origin = 'https://mathsuper.com';
const mime = { '.html':'text/html; charset=utf-8', '.js':'application/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2', '.txt':'text/plain' };

(async()=>{
  const snapshot = JSON.parse(await fs.readFile('static-next/src/static-data/snapshot.json','utf8'));
  const expected = snapshot.brand.Profile.SocialLinks;
  const legacyHTML = await fs.readFile('static-site/en/index.html','utf8');
  const footer = legacyHTML.match(/<nav class="footer-social"[\s\S]*?<\/nav>/)[0];
  const official = [...footer.matchAll(/<a[^>]*href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(official.length,13);
  assert.deepEqual(expected.map(x=>x.Url),official);
  assert.equal(new Set(expected.map(x=>x.Platform)).size,13);
  assert.ok(expected.every((x,i)=>x.IsEnabled && x.DisplayOrder===i && x.LabelAr && x.LabelEn));
  const icons = await fs.readFile('static-next/src/components/layout/socialLinks.tsx','utf8');
  assert.deepEqual([...icons.matchAll(/name: '([^']+)'/g)].map(m=>m[1]),expected.map(x=>x.Platform));
  assert.deepEqual([...icons.matchAll(/href: '([^']+)'/g)].map(m=>m[1]),official);
  const browser = await chromium.launch({headless:true});
  let checks=0;
  try {
    for(const width of [320,768,1440]) for(const colorScheme of ['light','dark']){
      const ctx=await browser.newContext({viewport:{width,height:900},colorScheme,serviceWorkers:'block'});
      const external=[];
      await ctx.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin!==origin){external.push(url.origin+url.pathname);return route.abort();}
        let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
        if(!file.startsWith(root+path.sep)&&file!==root)return route.abort();
        if(url.pathname.endsWith('/'))file=path.join(file,'index.html');
        try{return await route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)});}
        catch(error){if(error.code!=='ENOENT'&&error.code!=='EISDIR')throw error;return route.fulfill({status:404,body:'Not found'});}
      });
      const page=await ctx.newPage();
      const errors=[];page.on('pageerror',err=>errors.push(err.message));
      try {
        for(const locale of ['ar','en'])for(const slug of ['', 'contact/']){
          const response=await page.goto(origin+'/'+locale+'/'+slug,{waitUntil:'load'});
          assert.equal(response.status(),200);
          const selectors=['footer [data-social-brand-link]'];
          if(slug)selectors.push('.mw-contact-panel [data-social-brand-link]');
          for(const selector of selectors){
            const links=await page.locator(selector).evaluateAll(elements=>elements.map(a=>{
              const r=a.getBoundingClientRect();
              const svg=a.querySelector('svg');
              return {url:a.href,label:a.getAttribute('aria-label'),target:a.target,rel:a.rel,valid:r.width>=43.5&&r.height>=43.5&&r.left>=-.5&&r.right<=innerWidth+.5,icon:!!svg?.querySelector('path')&&!svg.classList.contains('lucide-external-link')};
            }));
            assert.deepEqual(links.map(x=>x.url),official);
            assert.deepEqual(links.map(x=>x.label),expected.map(x=>locale==='ar'?x.LabelAr:x.LabelEn));
            assert.ok(links.every(x=>x.target==='_blank'&&x.rel.includes('noopener')&&x.rel.includes('noreferrer')&&x.valid&&x.icon),JSON.stringify({locale,width,colorScheme,selector,links}));
            checks++;
          }
        }
        assert.deepEqual(errors,[]);
        assert.deepEqual(external,[]);
      }finally{await ctx.close();}
    }
  }finally{await browser.close();}
  console.log('PASS '+checks+' static-next exported footer/contact checks: 13 exact links/icons, AR/EN, three widths, light/dark, no external requests');
})().catch(err=>{console.error(err);process.exitCode=1;});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const full=fs.readFileSync(new URL('../static-site/assets/site.js',import.meta.url),'utf8');
const source=full.slice(full.indexOf('/* MI-003:'));
assert.ok(source.startsWith('/* MI-003:'));
const enabled=source.replace("enabled: false, reviewed: false, measurementId: ''","enabled: true, reviewed: true, measurementId: 'G-TEST123'");
function fixture(code,{path='/en/',choice='unset',dnt='0',gpc=false,search='',referrer='',hostname='mathsuper.com'}={}){
 const scripts=[],buttons=[],store=new Map([['mathsuper-static-marketing-v1',choice]]);
 const node=t=>({tag:t,children:[],append(...x){this.children.push(...x)},setAttribute(){},addEventListener(e,cb){this[e]=cb}});
 const window={};
 const document={documentElement:{lang:'en'},referrer,cookie:'',head:{append:x=>scripts.push(x)},querySelector:()=>node('footer'),createElement:t=>{const el=node(t);if(t==='button')buttons.push(el);return el}};
 const location={pathname:path,protocol:'https:',hostname,origin:'https://'+hostname,search,hash:'',reload(){}};
 vm.runInNewContext(code,{window,document,location,navigator:{doNotTrack:dnt,globalPrivacyControl:gpc},sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},URL,encodeURIComponent});
 return {scripts,buttons,window,store};
}
assert.equal(fixture(source,{choice:'adult-opt-in'}).scripts.length,0);
for (const opts of [{path:'/en/login',choice:'adult-opt-in'},{path:'/ar/stages/1',choice:'adult-opt-in'},{choice:'denied'},{choice:'adult-opt-in',dnt:'1'},{choice:'adult-opt-in',gpc:true},{choice:'adult-opt-in',search:'?email=fake'},{choice:'adult-opt-in',referrer:'https://example.test/?x=1'},{choice:'adult-opt-in',hostname:'other.test'}]) assert.equal(fixture(enabled,opts).scripts.length,0);
const accepted=fixture(enabled);
assert.equal(accepted.scripts.length,0);
accepted.buttons[0].click();
assert.equal(accepted.scripts.length,1);
assert.ok(accepted.scripts[0].src.startsWith('https://www.googletagmanager.com/gtag/js?id='));
assert.equal(accepted.window.dataLayer[0][2].analytics_storage,'denied');
assert.equal(accepted.window.dataLayer[1][2].ad_storage,'denied');
assert.equal(accepted.window.dataLayer[1][2].analytics_storage,'granted');
assert.equal(accepted.window.dataLayer[3][2].send_page_view,false);
assert.equal(accepted.window.dataLayer[4][1],'page_view');
accepted.buttons[0].click();
assert.equal(accepted.scripts.length,1);
accepted.buttons[1].click();
assert.equal(accepted.window['ga-disable-G-TEST123'],true);
assert.equal(accepted.store.get('mathsuper-static-marketing-v1'),'denied');
const privacy=fixture(enabled,{path:'/en/privacy/',choice:'adult-opt-in'});
assert.equal(privacy.scripts.length,0);
assert.equal(privacy.buttons.length,2);
console.log('PASS: default off, denied/unknown/private paths, GPC/DNT, query/referrer, opt-in, no duplicate, withdraw, privacy route');

const sitemap=fs.readFileSync(new URL('../static-site/sitemap.xml',import.meta.url),'utf8');
const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
assert.equal(urls.length,18);assert.equal(new Set(urls).size,18);
for (const url of urls) {const path=new URL(url).pathname; assert.match(path,/^\/(ar|en)\//); assert.ok(fs.existsSync(new URL('../static-site'+path+'index.html',import.meta.url)),path);}
assert.match(fs.readFileSync(new URL('../static-site/robots.txt',import.meta.url),'utf8'),/Sitemap: https:\/\/mathsuper.com\/sitemap\.xml/);
console.log('PASS static sitemap: 18 unique existing localized pages, robots sitemap reference');

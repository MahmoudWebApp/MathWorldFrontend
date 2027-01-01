// Dutch (NL) local QA student journey against the isolated fixture API and a
// development server. Never uses real accounts or production data. Dutch stays
// QA-only: the route opens only with NEXT_PUBLIC_DUTCH_QA_ENABLED=true in the
// development environment on a loopback API, so the production build must 404.
const {createRequire}=require('node:module');
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');

const base=process.env.DUTCH_QA_BASE||'http://127.0.0.1:4175';
// PRODUCTION_BASE='' disables the production check (for example after next dev has
// replaced the production build output in the same checkout).
const productionBase=process.env.PRODUCTION_BASE??'http://127.0.0.1:4173';
const fixturePort=4174;
// DUTCH_CONTENT=1: the fixture API answers Dutch requests with synthetic Dutch
// content (translated-content mode). Without it the journey checks the English
// fallback for untranslated API data.
const dutchContent=process.env.DUTCH_CONTENT==='1';
const arabic=/[\u0600-\u06FF]/u;
const token=['eyJhbGciOiJub25lIn0',Buffer.from(JSON.stringify({role:'Student',tier:'Premium',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'fixture'].join('.');

function status(url){
 return new Promise(resolve=>{
  const request=http.get(url,response=>{response.resume();resolve(response.statusCode||0);});
  request.on('error',()=>resolve(0));
  request.setTimeout(5000,()=>{request.destroy();resolve(0);});
 });
}

async function waitFor(url,timeout=180000){
 const started=Date.now();
 while(Date.now()-started<timeout){
  if(await status(url)!==0)return;
  await new Promise(resolve=>setTimeout(resolve,1500));
 }
 throw Error('Server did not start: '+url);
}

async function loadPlaywright(){
 if(process.env.PLAYWRIGHT_HOME)return createRequire(process.env.PLAYWRIGHT_HOME+'/package.json')('playwright');
 // Local runs may resolve the browser dependency through NODE_PATH.
 return createRequire(__filename)('playwright');
}

async function run(){
 fs.mkdirSync('mobile-browser-results',{recursive:true});
 let fixture;
 if(process.env.FIXTURE_API_EXTERNAL!=='true'){
  fixture=spawn(process.execPath,['scripts/mobile-browser-smoke.cjs','--api'],{stdio:'ignore'});
  await waitFor('http://127.0.0.1:'+fixturePort+'/api/users/profile',15000);
 }
 const {chromium}=await loadPlaywright();
 const browser=await chromium.launch({headless:true});
 const errors=[];
 const apiRequests=[];
 const track=page=>page.on('request',request=>{
  const url=new URL(request.url());
  if(url.pathname.startsWith('/api/'))apiRequests.push({path:url.pathname,acceptLanguage:request.headers()['accept-language'],language:request.headers()['x-language']});
 });
 const assertDutchApiRequests=(required=true)=>{
  // Public pages read curriculum on the server; signed-in pages call the API from the browser.
  if(apiRequests.length===0){assert(!required,'Student journey must call the fixture API');return;}
  for(const request of apiRequests){
   assert.equal(request.acceptLanguage,'nl',request.path+' Accept-Language');
   assert.equal(request.language,'nl',request.path+' X-Language');
  }
 };
 const assertNoArabic=async(page,label)=>{
  // API data without an approved Dutch value falls back to English, never to Arabic.
  // The locale toggle names the next language in its own script ("عربي").
  const text=(await page.locator('body').innerText()).split('\n').filter(line=>line.trim()!=='عربي').join('\n');
  assert.doesNotMatch(text,arabic,label+' leaks Arabic text into the Dutch journey');
 };
 const assertDutchDocument=async(page)=>{
  const wrapper=await page.locator('main').first().evaluate(el=>{const node=el.closest('[lang]');return {lang:node?.getAttribute('lang'),dir:node?.getAttribute('dir')};});
  assert.deepEqual(wrapper,{lang:'nl',dir:'ltr'});
 };
 const goto=async(page,path)=>page.goto(base+path,{waitUntil:'domcontentloaded',timeout:180000});

 try{
  const publicContext=await browser.newContext({viewport:{width:390,height:844}});
  await publicContext.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  const publicPage=await publicContext.newPage();
  publicPage.on('pageerror',error=>errors.push('public page error: '+error.message));
  track(publicPage);
  const response=await goto(publicPage,'/nl');
  assert(response&&response.ok(),'Dutch home responded '+response?.status());
  await publicPage.getByRole('heading',{name:'Ontdek de wereld van de wiskunde',exact:true}).waitFor({timeout:120000});
  const robots=await publicPage.locator('meta[name="robots"]').getAttribute('content');
  assert(robots&&/noindex/i.test(robots),'Dutch QA pages must stay noindex');
  assert.equal(await publicPage.locator('link[rel="alternate"][hreflang="nl"]').count(),0,'Dutch QA pages must not advertise an hreflang alternate');
  assertDutchApiRequests(false);
  await assertNoArabic(publicPage,'Dutch home');
  console.log('PASS Dutch public home',robots);

  apiRequests.length=0;
  await goto(publicPage,'/nl/login');
  await publicPage.getByRole('button',{name:'Inloggen',exact:true}).waitFor({timeout:120000});
  await publicPage.getByRole('link',{name:'Wachtwoord vergeten?',exact:true}).waitFor({timeout:30000});
  await assertNoArabic(publicPage,'Dutch login');
  console.log('PASS Dutch login');
  await publicContext.close();

  const studentContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await studentContext.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  await studentContext.addCookies([{name:'token',value:token,url:base}]);
  const page=await studentContext.newPage();
  page.on('pageerror',error=>errors.push('student page error: '+error.message));
  track(page);

  apiRequests.length=0;
  await goto(page,'/nl/dashboard');
  await page.locator('h1').filter({hasText:'Dashboard'}).first().waitFor({timeout:120000});
  assert(!page.url().includes('/login'),'Signed-in Dutch student must stay in the workspace');
  await assertDutchDocument(page);
  await assertNoArabic(page,'Dutch dashboard');
  assertDutchApiRequests();
  console.log('PASS Dutch student dashboard');

  apiRequests.length=0;
  await goto(page,'/nl/dashboard/categories');
  const categoryName=dutchContent?'Getallen en rekenbewerkingen':'Numbers and arithmetic operations';
  // Without Dutch content the catalog falls back to English; with it the approved Dutch name is shown.
  await page.getByRole('link',{name:categoryName,exact:true}).first().waitFor({timeout:120000});
  if(dutchContent)assert.equal(await page.getByRole('link',{name:'Numbers and arithmetic operations',exact:true}).count(),0,'Approved Dutch category name replaces the English fallback');
  await assertDutchDocument(page);
  await assertNoArabic(page,'Dutch categories');
  assertDutchApiRequests();
  console.log('PASS Dutch student categories');

  apiRequests.length=0;
  await goto(page,'/nl/dashboard/categories/1/1');
  await page.getByText(categoryName,{exact:true}).last().waitFor({timeout:120000});
  const crumbs=page.getByRole('navigation',{name:'Broodkruimelpad',exact:true});
  await crumbs.getByRole('link',{name:'Onderwerpen',exact:true}).waitFor({timeout:30000});
  await assertNoArabic(page,'Dutch topic problems');
  assertDutchApiRequests();

  apiRequests.length=0;
  await goto(page,'/nl/dashboard/problems/1?trackId=1&categoryId=1');
  const studio=page.locator('[data-problem-studio="student"]');
  await studio.waitFor({timeout:120000});
  assert.equal((await studio.locator('h1').innerText()).trim(),'Los de opgave op','Dutch solve heading');
  // The problem statement comes from the API in the request language.
  // KaTeX renders the mathematics, so compare the compacted text without whitespace.
  const statement=async()=>(await studio.innerText()).replace(/\s+/g,'');
  if(dutchContent){
   await studio.getByText(/Hoeveel is/).first().waitFor({timeout:30000});
   assert((await statement()).includes('1+1')&&!(await statement()).includes('Fixturequestion'),'Dutch problem statement replaces the English fixture text');
  }else{
   await studio.getByText('Fixture question 1',{exact:true}).first().waitFor({timeout:30000});
  }
  const resultButton=page.getByRole('button',{name:'Resultaat en uitwerking bekijken',exact:true});
  await resultButton.waitFor({timeout:30000});
  const dialog=page.getByRole('dialog');
  const next=dialog.getByRole('link',{name:'Volgende opgave',exact:true});
  await page.getByRole('link',{name:'Volgende opgave',exact:true}).waitFor({timeout:30000});
  assert.equal(await dialog.count(),0,'Solved result must not open automatically');
  await resultButton.click();
  await dialog.waitFor({timeout:10000});
  if(dutchContent)await dialog.getByText(/Eén plus één is twee/).first().waitFor({timeout:30000});
  await next.click();
  await page.waitForURL('**/nl/dashboard/problems/2?trackId=1&categoryId=1',{timeout:60000});
  if(dutchContent){
   await studio.getByText(/Hoeveel is/).first().waitFor({timeout:60000});
   assert((await statement()).includes('1+2')&&!(await statement()).includes('Fixturequestion'),'Second problem shows its own Dutch statement');
  }else{
   await page.getByText('Fixture question 2',{exact:true}).waitFor({timeout:60000});
  }
  await page.getByRole('button',{name:'Resultaat en uitwerking bekijken',exact:true}).click();
  if(dutchContent)await dialog.getByText(/Eén plus twee is drie/).first().waitFor({timeout:30000});
  await dialog.getByText('Geen andere onopgeloste opgaven beschikbaar in dit onderwerp.',{exact:true}).waitFor({timeout:30000});
  assert(await dialog.getByRole('button',{name:'Volgende opgave',exact:true}).isDisabled(),'Exhausted successor stays visible but disabled');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  await crumbs.getByRole('link',{name:dutchContent?'Getallen':'Numbers',exact:true}).click();
  await page.waitForURL('**/nl/dashboard/categories/1/1',{timeout:60000});
  await assertNoArabic(page,'Dutch problem studio');
  assertDutchApiRequests();
  console.log('PASS Dutch solve, result and next problem'+(dutchContent?' (translated Dutch content)':' (English fallback)'));
  await studentContext.close();

  if(productionBase&&await status(productionBase+'/en')!==0){
   assert.equal(await status(productionBase+'/nl'),404,'Production build must keep the Dutch route closed');
   assert.equal(await status(productionBase+'/en'),200,'Production build keeps English open');
   console.log('PASS production keeps Dutch route closed');
  }else{
   console.log('SKIP production Dutch route check: '+(productionBase?'production server not running':'PRODUCTION_BASE is empty'));
  }
 }finally{
  await browser.close();
  fixture?.kill();
 }
 assert.equal(errors.length,0,errors.join('; '));
 fs.writeFileSync('mobile-browser-results/dutch-journey-'+(dutchContent?'translated':'fallback')+'.json',JSON.stringify({errors,base,dutchContent},null,2));
}

run().catch(error=>{console.error(error);process.exitCode=1;});

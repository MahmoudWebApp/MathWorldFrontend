// Failure diagnostics only; never retry away a production smoke failure.
const {createRequire}=require('node:module');
const {chromium}=createRequire(process.env.PLAYWRIGHT_HOME+'/package.json')('playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const records=[];
 try{
  for(const width of [320,390,430]){
   const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});
   await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
   const page=await context.newPage();
   page.on('pageerror',e=>records.push({url:page.url(),message:e.stack||e.message}));
   page.on('console',m=>{if(m.type()==='error')records.push({url:page.url(),message:m.text()});});
   for(const route of ['/login','/register','/contact','/premium','/stages','/forgot-password']){
    try{await page.goto('http://127.0.0.1:4175/en'+route,{waitUntil:'domcontentloaded',timeout:45000});await page.waitForTimeout(1000);}
    catch(e){records.push({route,message:e.message});}
   }
   await context.close();
  }
 }finally{await browser.close();fs.mkdirSync('mobile-browser-results',{recursive:true});fs.writeFileSync('mobile-browser-results/hydration-dev.json',JSON.stringify(records,null,2));console.log(JSON.stringify(records,null,2));}
})().catch(e=>{console.error(e);process.exitCode=1;});

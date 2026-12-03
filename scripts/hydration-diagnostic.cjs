// Failure diagnostics only; never retry away a production smoke failure.
const {createRequire}=require('node:module');
const {chromium}=createRequire(process.env.PLAYWRIGHT_HOME+'/package.json')('playwright');
const fs=require('node:fs');
// Production-only diagnostics: React can catch the hydration sentinel before
// pageerror fires. Inspect just the paused component ancestry; never log props,
// tokens, or arbitrary DOM text. This runs only after a failed smoke suite.
async function inspectProduction(browser,records){
 // Match the failing architecture-en-light-768 smoke case exactly.
 // Retain the existing phone authentication diagnostic cases.
 for(const [width,scheme] of [[360,'light'],[360,'dark'],[390,'light'],[430,'dark'],[768,'light']]){
  const architecture=width===360||width===768;
  const context=await browser.newContext({viewport:{width,height:architecture?900:844},isMobile:!architecture,hasTouch:!architecture,deviceScaleFactor:1,colorScheme:scheme,...(architecture?{reducedMotion:'reduce'}:{})});
  try{
   await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
   const page=await context.newPage();
   const cdp=await context.newCDPSession(page);
   const report=(message,extra={})=>records.push({environment:'production',width,scheme,url:page.url(),message,...extra});
   page.on('pageerror',e=>report(e.stack||e.message));
   await cdp.send('Debugger.enable');
   cdp.on('Debugger.paused',async event=>{
    try{
     const description=event.data?.description||event.data?.value||'';
     if(!/Hydration Mismatch Exception|Minified React error #418|hydration mismatch/i.test(String(description))&&!event.callFrames.some(f=>f.functionName==='rD'&&f.url.includes('/_next/static/')))return;
     const found=[];
     for(const frame of event.callFrames.slice(0,6)){
      for(const scope of frame.scopeChain.filter(s=>s.type==='local')){
       if(!scope.object.objectId)continue;
       const props=await cdp.send('Runtime.getProperties',{objectId:scope.object.objectId,ownProperties:true});
       for(const entry of props.result.slice(0,50)){
        if(!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(entry.name)||entry.value?.type!=='object'||!entry.value.objectId)continue;
        const expression='(()=>{try{let f='+entry.name+';if(!f||typeof f.tag!=="number"||!("return" in f)||!("pendingProps" in f))return null;const p=[];for(let i=0;f&&i<12;i++,f=f.return){const t=f.elementType||f.type;let name=typeof t==="string"?t:(t&&(t.displayName||t.name))||null;p.push({tag:f.tag,name:typeof name==="string"?name:null});}return p;}catch{return null;}})()';
        const value=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:frame.callFrameId,expression,returnByValue:true,silent:true});
        if(Array.isArray(value.result.value))found.push({frame:frame.functionName,ancestry:value.result.value});
        if(found.length>=3)break;
       }
       if(found.length>=3)break;
      }
      if(found.length>=3)break;
     }
     report('React hydration exception',{componentAncestry:found,frames:event.callFrames.slice(0,5).map(f=>({function:f.functionName,url:f.url,line:f.location.lineNumber,column:f.location.columnNumber}))});
    }catch(error){report('Hydration diagnostic could not inspect frame',{diagnosticError:String(error.message||error)});}
    finally{await cdp.send('Debugger.resume').catch(()=>{});}
   });
   await cdp.send('Debugger.setPauseOnExceptions',{state:'all'});
   for(let round=0;round<3;round++){
    for(const route of (architecture?['']:['/login','/forgot-password','/stages','/premium'])){
     try{await page.goto('http://127.0.0.1:4173/en'+route,{waitUntil:'domcontentloaded',timeout:25000});await page.waitForTimeout(600);}
     catch(error){report('Diagnostic navigation failed',{route,round,diagnosticError:error.message});}
    }
   }
   await cdp.send('Debugger.setPauseOnExceptions',{state:'none'});
   await cdp.detach();
  }finally{await context.close();}
 }
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 const records=[];
 const productionOnly=process.argv.includes('--production-only');
 const developmentOnly=process.argv.includes('--development-only');
 try{
  if(!developmentOnly)await inspectProduction(browser,records).catch(error=>records.push({environment:'production',message:'Diagnostic setup failed: '+error.message}));
  // Reproduce the failed tablet navigation as well as the original phone routes.
  if(!productionOnly)for(const [width,scheme] of [[320,'dark'],[360,'light'],[360,'dark'],[390,'dark'],[430,'dark'],[768,'light'],[1440,'dark']]){
   const architecture=width===360||width===768;
   const phone=width<768&&!architecture;
   const context=await browser.newContext({viewport:{width,height:phone?844:900},isMobile:phone,hasTouch:phone,deviceScaleFactor:1,colorScheme:scheme,...(architecture?{reducedMotion:'reduce'}:{})});
   await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
   const page=await context.newPage();
   page.on('pageerror',e=>records.push({width,url:page.url(),message:e.stack||e.message}));
   page.on('console',m=>{if(m.type()==='error')records.push({width,url:page.url(),message:m.text()});});
   for(const route of (phone?['/login','/register','/contact','/premium','/stages','/forgot-password']:architecture?['','/stages','/contact']:['/stages','/contact'])){
    try{await page.goto('http://127.0.0.1:4175/en'+route,{waitUntil:'domcontentloaded',timeout:45000});await page.waitForTimeout(1000);}
    catch(e){records.push({width,route,message:e.message});}
   }
   await context.close();
  }
 }finally{await browser.close();fs.mkdirSync('mobile-browser-results',{recursive:true});fs.writeFileSync('mobile-browser-results/'+(productionOnly?'hydration-production.json':'hydration-dev.json'),JSON.stringify(records,null,2));console.log(JSON.stringify(records,null,2));}
})().catch(e=>{console.error(e);process.exitCode=1;});

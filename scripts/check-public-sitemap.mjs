import assert from 'node:assert/strict';
import fs from 'node:fs';

let transpile;
try {
  const {default:ts}=await import('typescript');
  transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
} catch(error) {
  if(error.code!=='ERR_MODULE_NOT_FOUND') throw error;
  const {stripTypeScriptTypes}=await import('node:module');
  if(!stripTypeScriptTypes) throw error;
  transpile=s=>stripTypeScriptTypes(s,{mode:'transform'});
}
const moduleUrl=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const beforeFetch=globalThis.fetch;
const prevApi=process.env.NEXT_PUBLIC_API_BASE_URL;
const prevSite=process.env.NEXT_PUBLIC_SITE_URL;
process.env.NEXT_PUBLIC_API_BASE_URL='https://fixture.invalid/api';
process.env.NEXT_PUBLIC_SITE_URL='https://fixture.invalid';
const libJs=transpile(fs.readFileSync('src/lib/publicCurriculum.ts','utf8').replace("import 'server-only';",''));
const routeJs=transpile(fs.readFileSync('src/app/sitemap.ts','utf8')).replace("from '@/lib/publicCurriculum'","from '"+moduleUrl(libJs)+"'");
const {default:sitemap,revalidate,maxDuration}=await import(moduleUrl(routeJs));
const stages=[1,2,3,4].map(Id=>({Id,NameAr:'مرحلة '+Id,NameEn:'Stage '+Id,Order:Id}));
let requests=[];
const respond=body=>new Response(JSON.stringify(body),{status:200});
function mock(fn) {
  requests=[];
  globalThis.fetch=async (url,options)=>{
    requests.push({url,options});
    return fn();
  };
}
try {
  mock(()=>respond({Success:true,Data:stages}));
  const entries=await sitemap();
  assert.equal(revalidate,0);
  assert.equal(maxDuration,60);
  assert.equal(entries.length,16);
  assert.equal(new Set(entries.map(x=>x.url)).size,16);
  for(const locale of ['ar','en']) {
    for(const path of ['', '/about','/premium','/stages',...stages.map(s=>'/stages/'+s.Id)]) {
      const item=entries.find(x=>x.url==='https://fixture.invalid/'+locale+path);
      assert.ok(item,path);
      assert.deepEqual(item.alternates.languages,{ar:'https://fixture.invalid/ar'+path,en:'https://fixture.invalid/en'+path});
    }
  }
  assert.ok(entries.every(x=>!/(\/nl(?:\/|$)|\/tracks\/|#|\/admin|\/dashboard|\/login|\/register)/.test(x.url)));
  assert.equal(requests.length,1);
  assert.equal(requests[0].url,'https://fixture.invalid/api/stages');
  assert.equal(requests[0].options.next.revalidate,120);
  assert.ok(requests[0].options.signal instanceof AbortSignal);
  // Neither network errors nor malformed/empty successes may return an
  // apparently valid sitemap containing only the static public URLs.
  const bad=[
    ()=>{throw new DOMException('timeout','TimeoutError')},
    ()=>new Response('',{status:503}),
    ()=>new Response('not JSON',{status:200}),
    ()=>respond({Success:false,Data:stages}),
    ()=>respond({Success:true,Data:[]}),
    ()=>respond({Success:true,Data:[...stages,stages[0]]}),
    ()=>respond({Success:true,Data:[{...stages[0],Id:-1}]}),
    ()=>respond({Success:true,Data:[{...stages[0],NameEn:''}]}),
  ];
  for(const scenario of bad){
    mock(scenario);
    await assert.rejects(sitemap);
  }
  mock(()=>respond({Success:true,Data:stages}));
  assert.equal((await sitemap()).length,16,'recovers after upstream outage');
  console.log('PASS sitemap: 16 canonical AR/EN URLs, reciprocal alternates, no redirects/private/NL, 8 failure cases and recovery');
} finally {
  globalThis.fetch=beforeFetch;
  if(prevApi===undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL; else process.env.NEXT_PUBLIC_API_BASE_URL=prevApi;
  if(prevSite===undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL=prevSite;
}

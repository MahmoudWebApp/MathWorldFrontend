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
const source = fs.readFileSync('src/lib/marketingMetrics.ts','utf8');
const js = transpile(source);
const {approvedPublicPath,readMarketingMeasurement,privacySignal,acceptsMarketingMeasurement}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
for (const lang of ['ar','en']) for (const slug of ['','/about','/contact','/stages']) {
 const path='/'+lang+slug;
 assert.equal(approvedPublicPath(path),path);
 assert.equal(approvedPublicPath(path+'/'),path);
 assert.equal(readMarketingMeasurement({path,consent:'adult-opt-in'}),path);
}
for (const path of ['/en/login','/ar/register','/en/dashboard','/en/admin','/ar/supervisor','/ar/stages/1','/en/privacy','/nl','/en?email=foo','/en#id','https://mathsuper.com/en','/en//','/en/about?x=1']) assert.equal(approvedPublicPath(path),null,path);
assert.equal(readMarketingMeasurement({path:'/en',consent:'denied'}),null);
assert.equal(readMarketingMeasurement({path:'/en',consent:'adult-opt-in',email:'fake'}),null);
assert.equal(readMarketingMeasurement({path:'/en'}),null);
assert.equal(acceptsMarketingMeasurement('unset'),false);
assert.equal(privacySignal('1',false),true);
assert.equal(privacySignal('0',true),true);
assert.equal(privacySignal('0',false),false);
const env=fs.readFileSync('.env.example','utf8');
assert.match(env,/NEXT_PUBLIC_MARKETING_ANALYTICS_ENABLED=false/);
assert.match(env,/MATHSUPER_GA4_APPROVED=false/);
assert.match(env,/MATHSUPER_GA4_API_SECRET=\r?\n/);
console.log('PASS public allowlist, deny/default, strict payload and privacy signals, disabled config');

// Exercise the actual relay with only a mock HTTP receiver; no Google request or real secret.
const relaySource=fs.readFileSync('src/app/api/marketing-metrics/route.ts','utf8');
const libUrl='data:text/javascript;base64,'+Buffer.from(js).toString('base64');
const relayJs=transpile(relaySource)
  .replace("from 'next/server'", "from 'data:text/javascript,export const NextResponse=Response'")
  .replace("from '@/lib/marketingMetrics'", "from '"+libUrl+"'");
const {POST}=await import('data:text/javascript;base64,'+Buffer.from(relayJs).toString('base64'));
const origin='https://qa.example.test';
function req(payload,options={}){
 const r=new Request(origin+'/api/marketing-metrics',{
   method:'POST',headers:{origin,'sec-fetch-site':'same-origin','content-type':'application/json',...options.headers},
   body:JSON.stringify(payload),
 });
 Object.defineProperty(r,'cookies',{value:{has:()=>options.auth===true}});
 return r;
}
const sample={path:'/en/about',consent:'adult-opt-in'};
const savedFetch=globalThis.fetch;
let received=[];
globalThis.fetch=async (url,options)=>{received.push([url,options]);return new Response(null,{status:204});};
try {
 process.env.NEXT_PUBLIC_MARKETING_ANALYTICS_ENABLED='false';
 process.env.MATHSUPER_GA4_APPROVED='true';
 assert.equal((await POST(req(sample))).status,404);
 process.env.NEXT_PUBLIC_MARKETING_ANALYTICS_ENABLED='true';
 process.env.MATHSUPER_GA4_APPROVED='false';
 assert.equal((await POST(req(sample))).status,404);
 process.env.MATHSUPER_GA4_APPROVED='true';
 process.env.MATHSUPER_GA4_MEASUREMENT_ID='G-TEST123';
 process.env.MATHSUPER_GA4_API_SECRET='TEST_ONLY_NOT_A_SECRET';
 process.env.MATHSUPER_METRICS_ORIGIN=origin;
 assert.equal((await POST(req(sample,{auth:true}))).status,403);
 assert.equal((await POST(req(sample,{headers:{origin:'https://other.invalid'}}))).status,403);
 assert.equal((await POST(req(sample,{headers:{'sec-gpc':'1'}}))).status,403);
 assert.equal((await POST(req({...sample,path:'/en/dashboard'}))).status,400);
 assert.equal((await POST(req({...sample,consent:'denied'}))).status,400);
 assert.equal((await POST(req({...sample,extra:'x'.repeat(600)}))).status,413);
 assert.equal(received.length,0);
 assert.equal((await POST(req(sample))).status,204);
 assert.equal(received.length,1);
 const [url,opts]=received[0];
 assert.equal(url.origin,'https://www.google-analytics.com');
 assert.equal(url.pathname,'/mp/collect');
 assert.equal(url.searchParams.get('api_secret'),'TEST_ONLY_NOT_A_SECRET');
 const payload=JSON.parse(opts.body);
 assert.deepEqual(Object.keys(payload).sort(),['client_id','consent','events']);
 assert.deepEqual(payload.consent,{ad_user_data:'DENIED',ad_personalization:'DENIED'});
 assert.deepEqual(payload.events,[{name:'page_view',params:{page_location:origin+'/en/about'}}]);
 assert.match(payload.client_id,/^\d+\.\d+$/);
 console.log('PASS relay: two off gates, auth/cross-origin/GPC, malformed/private/oversize input, sanitized mocked outbound request');
} finally { globalThis.fetch=savedFetch; }

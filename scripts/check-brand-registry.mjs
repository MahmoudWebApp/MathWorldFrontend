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
const {editableBrandProfile,withOfficialSocialLinks}=await import(moduleUrl(transpile(fs.readFileSync('src/lib/brandRegistry.ts','utf8'))));
const payload=JSON.parse(fs.readFileSync('docs/mi-002-social-links.json','utf8')).SocialLinks;
const api=fs.readFileSync('src/store/api/platformBrandApi.ts','utf8');
const registry=api.match(/export const defaultSocialLinks: PlatformSocialLink\[\] = \[[\s\S]*?\n\];/)?.[0];
assert.ok(registry);
const {defaultSocialLinks}=await import(moduleUrl(transpile("interface PlatformSocialLink { Platform:string; LabelAr:string; LabelEn:string; Url:string; IsEnabled:boolean; DisplayOrder:number }\n"+registry)));
assert.deepEqual(defaultSocialLinks,payload);
assert.equal(payload.length,13);
assert.equal(new Set(payload.map(l=>l.Platform.toLowerCase())).size,13);
assert.ok(payload.every((link,index)=>link.IsEnabled&&link.DisplayOrder===index&&new URL(link.Url).protocol==='https:'));
const initial={NameAr:'MathSuper',NameEn:'MathSuper',LogoUrl:'https://fixture.invalid/logo.png',SupportEmail:null,DescriptionEn:null,Phone:undefined,SocialLinks:[{...payload[0],IsEnabled:false}]};
const original=structuredClone(initial);
const editable=editableBrandProfile(initial);
assert.deepEqual(editable,initial);
assert.notEqual(editable,initial);
const proposed=withOfficialSocialLinks(editable,defaultSocialLinks);
assert.deepEqual(proposed,{...original,SocialLinks:payload});
assert.deepEqual(initial,original);
assert.notEqual(proposed.SocialLinks,defaultSocialLinks);
assert.notEqual(proposed.SocialLinks[0],defaultSocialLinks[0]);
assert.equal(proposed.SupportEmail,null);
assert.equal(proposed.DescriptionEn,null);
assert.equal(proposed.Phone,undefined);
console.log('PASS 13 official links, exact payload match, immutable clone, no unrelated public profile changes');

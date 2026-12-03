// Read-only candidate inventory. No deletions and no new dependencies.
import ts from 'typescript';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';

const root=process.cwd();
const src=path.join(root,'src');
const rel=p=>path.relative(root,p).split(path.sep).join('/');
const config=ts.readConfigFile(path.join(root,'tsconfig.json'),ts.sys.readFile);
if(config.error)throw new Error('Cannot read tsconfig');
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,root);
if(parsed.errors.length)throw new Error('Cannot parse tsconfig');
const ignored=new Set(['node_modules','.git','.next','coverage','mobile-browser-results']);
function walk(dir){
  if(!fs.existsSync(dir))return [];
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const f=path.join(dir,e.name);
    if(e.isDirectory())return ignored.has(e.name)?[]:walk(f);
    return e.isFile()&&/\.(?:[cm]?[jt]sx?)$/.test(e.name)&&!e.name.endsWith('.d.ts')?[f]:[];
  });
}
const files=walk(src);
const known=new Set(files.map(f=>path.resolve(f)));
const inbound=new Map(files.map(f=>[path.resolve(f),new Set()]));
const dynamic=[];
const manifest=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const dependencies=new Map(Object.keys(manifest.dependencies??{}).map(name=>[name,new Set()]));
const dependencyName=spec=>spec.startsWith('@')?spec.split('/').slice(0,2).join('/'):spec.split('/')[0];
const cache=ts.createModuleResolutionCache(root,p=>p,parsed.options);
function scan(file){
  const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
  function add(spec){
    if(!spec)return;
    const dep=dependencyName(spec);
    if(dependencies.has(dep))dependencies.get(dep).add(rel(file));
    const resolved=ts.resolveModuleName(spec,file,parsed.options,ts.sys,cache).resolvedModule?.resolvedFileName;
    if(resolved&&known.has(path.resolve(resolved))&&path.resolve(resolved)!==path.resolve(file))inbound.get(path.resolve(resolved)).add(rel(file));
  }
  function visit(n){
    if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier&&ts.isStringLiteralLike(n.moduleSpecifier))add(n.moduleSpecifier.text);
    if(ts.isImportEqualsDeclaration(n)&&ts.isExternalModuleReference(n.moduleReference)&&n.moduleReference.expression&&ts.isStringLiteralLike(n.moduleReference.expression))add(n.moduleReference.expression.text);
    if(ts.isImportTypeNode(n)&&ts.isLiteralTypeNode(n.argument)&&ts.isStringLiteralLike(n.argument.literal))add(n.argument.literal.text);
    if(ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||(ts.isIdentifier(n.expression)&&n.expression.text==='require'))){
      const arg=n.arguments[0];
      if(arg&&ts.isStringLiteralLike(arg))add(arg.text);
      else dynamic.push(rel(file)+':'+(source.getLineAndCharacterOfPosition(n.getStart(source)).line+1));
    }
    // Test scripts may read a literal source path and transpile it rather than import it.
    if(ts.isCallExpression(n)&&((ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='readFileSync')||(ts.isIdentifier(n.expression)&&n.expression.text==='readFileSync'))){
      const arg=n.arguments[0];
      if(arg&&ts.isStringLiteralLike(arg)){
        const target=path.resolve(root,arg.text);
        if(known.has(target)&&target!==path.resolve(file))inbound.get(target).add(rel(file));
      }
    }
    ts.forEachChild(n,visit);
  }
  visit(source);
}
const extra=[...walk(path.join(root,'scripts')),...walk(path.join(root,'tests')),...fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isFile()&&/\.(?:[cm]?[jt]sx?)$/.test(e.name)&&!e.name.endsWith('.d.ts')).map(e=>path.join(root,e.name))];
for(const file of [...files,...extra])scan(file);
// Exclude framework-convention roots and keep the report explicitly non-authoritative.
const eligible=files.filter(f=>/^src\/(components|hooks|lib|utils|store)\//.test(rel(f)));
const candidates=eligible.filter(f=>inbound.get(path.resolve(f)).size===0).map(rel).sort();
console.log(JSON.stringify({scannedSourceFiles:files.length,scannedAdditionalFiles:extra.length,eligibleFiles:eligible.length,noStaticInboundCandidates:candidates,unresolvedDynamicCalls:[...new Set(dynamic)].sort(),warning:'Candidates only. Next.js conventions, generated references, string-based lookup, asset loading, tests and external consumers require manual verification. Do not delete automatically.'},null,2));

// External dependencies may also be used by CSS, framework config, plugins,
// command-line scripts, or dynamic loaders. Report, never automatically delete.
console.log(JSON.stringify({
  directDependencyImportCounts:Object.fromEntries([...dependencies].map(([name,uses])=>[name,uses.size])),
  noStaticDirectImports:[...dependencies].filter(([,uses])=>uses.size===0).map(([name])=>name),
  warning:'No static JS/TS import is only a candidate, not proof a package is unused.'
},null,2));

 // Public assets may be linked from email, manifests, generated URLs or external clients.
 // Exact duplicates are evidence for review only, never automatic deletion.
const publicRoot=path.join(root,'public');
function allAssets(dir){
  if(!fs.existsSync(dir))return [];
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const f=path.join(dir,e.name);
    return e.isDirectory()?allAssets(f):e.isFile()?[f]:[];
  });
}
const assets=allAssets(publicRoot);
const assetGroups=new Map();
for(const file of assets){
  const hash=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const group=assetGroups.get(hash)??[];
  group.push(rel(file));assetGroups.set(hash,group);
}
const flattenKeys=(obj,prefix='')=>Object.entries(obj).flatMap(([k,v])=>
  v&&typeof v==='object'&&!Array.isArray(v)?flattenKeys(v,prefix+k+'.'):[prefix+k]);
const localeKeys=locale=>new Set(flattenKeys(JSON.parse(fs.readFileSync(path.join(root,'messages',locale+'.json'),'utf8'))));
const ar=localeKeys('ar'),en=localeKeys('en');
console.log(JSON.stringify({
  publicAssetCount:assets.length,
  publicAssetBytes:assets.reduce((sum,f)=>sum+fs.statSync(f).size,0),
  exactDuplicateAssetGroups:[...assetGroups.values()].filter(g=>g.length>1),
  translationKeys:{ar:ar.size,en:en.size,arOnly:[...ar].filter(k=>!en.has(k)),enOnly:[...en].filter(k=>!ar.has(k))},
  warning:'Preserve public URLs, generated assets, dynamic translations and externally referenced files until consumers are verified.'
},null,2));

// Guard retired modules against real identifier and string-literal references.
// Comments and documentation are not executable references.
for(const file of [...files,...extra]){
  if(path.resolve(file)===path.resolve(root,'scripts/audit-source-references.mjs'))continue;
  const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
  function guard(n){
    const value=ts.isIdentifier(n)||ts.isStringLiteralLike(n)?n.text:'';
    if(/^(?:ProblemFilters|StagePremiumCard)$/.test(value)||/home\/StatsSection(?:\b|\.)|(?:components\/ui|\/ui)\/(?:Select|Textarea|Input)(?:\b|\.)/.test(value)||(/\/components\/home\//.test('/'+rel(file))&&/^\.\/StatsSection(?:\b|\.)/.test(value))){
      throw new Error('Retired component reference: '+rel(file));
    }
    ts.forEachChild(n,guard);
  }
  guard(source);
}

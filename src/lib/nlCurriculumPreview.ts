type Category = { Id: number; NameNl: string; ProblemsCount: number; SkillsCount: number };
type Track = { Code: string; StageId: number; NameNl: string; ProblemsCount: number; SkillsCount: number; ExtensionProblemsCount: number; Categories: Category[] };
export type CurriculumPreview = { Version: 'nl-curriculum-v060'; PreviewOnly: true; DistinctProblemsCount: number; Items: Track[] };
const codes = new Set(['MSNL-PO-BAND-A','MSNL-PO-BAND-B','MSNL-VO-UB','MSNL-HAVO-UPPER','MSNL-VWO-UPPER','MSNL-WO']);
function obj(x: unknown): Record<string, unknown> { if (!x || typeof x !== 'object' || Array.isArray(x)) throw Error('Invalid preview'); return x as Record<string, unknown>; }
function count(x: unknown): number { if (typeof x !== 'number' || !Number.isSafeInteger(x) || x < 0 || x > 100000) throw Error('Invalid count'); return x; }
function name(x: unknown): string { if (typeof x !== 'string' || !x.trim() || x.length > 300) throw Error('Invalid label'); return x; }
function list(x: unknown, max: number): unknown[] { if (!Array.isArray(x) || x.length > max) throw Error('Invalid list'); return x; }
export function parseCurriculumPreview(value: unknown): CurriculumPreview {
  const r = obj(value);
  if (r.Version !== 'nl-curriculum-v060' || r.PreviewOnly !== true) throw Error('Invalid preview version');
  const items = list(r.Items, 6).map(v => {
    const t = obj(v); const Code = name(t.Code); if (!codes.has(Code)) throw Error('Invalid track');
    const Categories = list(t.Categories, 200).map(v => {const c=obj(v);return {Id:count(c.Id),NameNl:name(c.NameNl),ProblemsCount:count(c.ProblemsCount),SkillsCount:count(c.SkillsCount)};});
    const ProblemsCount=count(t.ProblemsCount), SkillsCount=count(t.SkillsCount), ExtensionProblemsCount=count(t.ExtensionProblemsCount);
    if (Categories.reduce((a,c)=>a+c.ProblemsCount,0)!==ProblemsCount || new Set(Categories.map(c=>c.Id)).size!==Categories.length || ExtensionProblemsCount>ProblemsCount || SkillsCount>ProblemsCount || Categories.some(c=>c.Id===0||c.SkillsCount>c.ProblemsCount)) throw Error('Invalid totals');
    return {Code,StageId:count(t.StageId),NameNl:name(t.NameNl),ProblemsCount,SkillsCount,ExtensionProblemsCount,Categories};
  });
  const distinct=count(r.DistinctProblemsCount);
  if (new Set(items.map(t=>t.Code)).size!==items.length || distinct>items.reduce((n,t)=>n+t.ProblemsCount,0) || items.some(t=>t.ProblemsCount>distinct || t.StageId<1 || t.StageId>4)) throw Error('Invalid track totals');
  return {Version:'nl-curriculum-v060',PreviewOnly:true,DistinctProblemsCount:distinct,Items:items};
}
export function previewUrl(base: string): URL {
  const u=new URL(base);
  if (u.username || u.password || u.search || u.hash || !['/api','/api/'].includes(u.pathname)) throw Error('Invalid API URL');
  if (!(u.protocol==='https:' || (u.protocol==='http:' && ['localhost','127.0.0.1'].includes(u.hostname)))) throw Error('Invalid API scheme');
  u.pathname='/api/nl-curriculum/preview'; return u;
}

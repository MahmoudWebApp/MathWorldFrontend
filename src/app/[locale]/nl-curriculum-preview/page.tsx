import { notFound } from 'next/navigation';
import { parseCurriculumPreview, previewUrl, type CurriculumPreview } from '@/lib/nlCurriculumPreview';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Nederlandse leerpaden – QA', robots: { index: false, follow: false } };

export default async function DutchCurriculumPreviewPage() {
  if (process.env.MATHSUPER_NL_CURRICULUM_PREVIEW !== 'true' || !process.env.MATHSUPER_NL_PREVIEW_API_BASE_URL) notFound();
  let result: CurriculumPreview;
  try {
    const response=await fetch(previewUrl(process.env.MATHSUPER_NL_PREVIEW_API_BASE_URL), {
      cache:'no-store', redirect:'error', credentials:'omit', signal:AbortSignal.timeout(10000),
      headers:{'X-Language':'nl','Accept-Language':'nl','Accept':'application/json'},
    });
    if (!response.ok) throw Error('Unavailable');
    result=parseCurriculumPreview(await response.json());
  } catch { return <main lang="nl" dir="ltr" className="mx-auto max-w-4xl p-6"><h1 className="text-2xl font-bold">Nederlandse leerpaden</h1><p role="status">De testcatalogus is niet beschikbaar.</p></main>; }
  return <main lang="nl" dir="ltr" className="mx-auto max-w-5xl space-y-5 p-6">
    <h1 className="text-2xl font-bold">Nederlandse leerpaden (QA)</h1>
    <p>{result.DistinctProblemsCount} unieke opgaven. Alleen ter controle; geen oefeningen of voortgang.</p>
    {result.Items.map(t=><section key={t.Code} className="rounded-xl border border-border p-4">
      <h2 className="text-lg font-semibold">{t.NameNl}</h2>
      <p>{t.ProblemsCount} opgaven · {t.SkillsCount} vaardigheden{t.ExtensionProblemsCount>0?' · '+t.ExtensionProblemsCount+' verdieping':''}</p>
      <ul className="mt-3 divide-y">{t.Categories.map(c=><li key={c.Id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{c.NameNl}</span><span>{c.ProblemsCount}</span></li>)}</ul>
    </section>)}
  </main>;
}

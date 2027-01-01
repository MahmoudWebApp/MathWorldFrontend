'use client';
import {useFileProgress} from '@/components/ui/useFileProgress';
import {StudentGridHeader} from '@/components/dashboard/StudentGridHeader';
import studio from '@/components/dashboard/AccountStudio.module.css';
import {useEffect,useRef,useState} from 'react';
import {useLocale} from 'next-intl';
import {useSelector} from 'react-redux';
import type {RootState} from '@/store';
import {Pagination} from '@/components/ui/Pagination';
import {Link} from '@/i18n/routing';
import {getIntlLocale, pickLocaleText, pickLocalizedField} from '@/i18n/text';
import {Award,Download,Printer} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle} from '@/components/ui/Dialog';
import {MathWorldLoading,MathWorldSkeleton} from '@/components/ui/MathWorldLoading';
import {useGetCertificatePageQuery,useGetCertificateEligibilityQuery,useIssueCertificateMutation,useDownloadCertificateMutation,useGetLearningJourneyQuery,useGetStudentEntitlementQuery,type CertificateScope,type CertificateRecord} from '@/store/api/usersApi';

export default function CertificatesPage(){
  const owner=useSelector((s:RootState)=>s.auth.user?.Id);
  const stage=useSelector((s:RootState)=>s.auth.user?.CurrentStageId);
  const locale=useLocale();
  const journey=useGetLearningJourneyQuery(undefined,{skip:!owner,refetchOnMountOrArgChange:true});
  const j=journey.currentData;
  if(!owner)return null;
  if(journey.isError)return <button type="button" onClick={()=>void journey.refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button>;
  if(!j||(stage!=null&&j.StageId!==stage))return <MathWorldLoading compact/>;
  const scope=`${owner}:${j.StageId}:${j.TrackId??0}`;
  return <CertificateWorkspace key={scope} scope={scope}/>;
}
function CertificateWorkspace({scope}:{scope:string}){
  const locale=useLocale();
  const journey=useGetLearningJourneyQuery();
  const plan=useGetStudentEntitlementQuery(undefined,{refetchOnMountOrArgChange:true});
  const active=journey.currentData?.CertificatesEnabled===true;
  const [page,setPage]=useState(1);
  const list=useGetCertificatePageQuery({page,scope},{skip:!active,refetchOnMountOrArgChange:true});
  const last=Math.max(1,Math.ceil((list.currentData?.Total??0)/5));
  useEffect(()=>{if(list.currentData&&page>last)setPage(last);},[list.currentData,page,last]);
  const j=journey.currentData;
  return <main data-account-studio="certificates" className={studio.workspace}>
    <StudentGridHeader tone="certificate" icon={Award} title={pickLocaleText(locale,'الشهادات','Certificates','Certificaten')} kicker={pickLocaleText(locale,'سجل الإنجاز الأكاديمي','ACADEMIC RECORD','STUDIERESULTATEN')}/>
    {journey.isLoading?<MathWorldSkeleton kind="certificate" count={5}/>:journey.isError?<button onClick={()=>void journey.refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button>:!active?<p>{pickLocaleText(locale,'الشهادات غير متاحة حالياً.','Certificates are not available.','Certificaten zijn momenteel niet beschikbaar.')}</p>:<>
      {list.isFetching&&!list.currentData?<section className="space-y-3"><h2 className="font-bold">{pickLocaleText(locale,'الشهادات الصادرة','Issued certificates','Uitgegeven certificaten')}</h2><MathWorldSkeleton kind="certificate" count={5}/></section>:list.isError?<button onClick={()=>void list.refetch()}>{pickLocaleText(locale,'إعادة تحميل الشهادات','Reload certificates','Certificaten opnieuw laden')}</button>:<>
        {list.currentData?.IssuanceEnabled&&plan.isError&&<div role="alert" className="rounded-xl border p-4"><p>{pickLocaleText(locale,'تعذّر التحقق من الاشتراك.','Could not verify your subscription.','Kan je abonnement niet verifiëren.')}</p><button className="text-primary underline" onClick={()=>void plan.refetch()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button></div>}
        {list.currentData?.IssuanceEnabled&&!plan.isError&&plan.currentData?.IsPremium&&j&&<IssuePanel key={j.StageId+':'+(j.TrackId??0)} stageId={j.StageId} trackId={j.TrackId} categories={j.Categories.filter(c=>c.IsLocked===false&&c.TotalProblems>=5)} onIssued={()=>setPage(1)}/>}
        <section data-issued-certificates className={studio.archive}><h2 className="font-bold">{pickLocaleText(locale,'الشهادات الصادرة','Issued certificates','Uitgegeven certificaten')}</h2>{list.currentData?.Items.map(c=><CertificateCard key={c.Id} c={c}/>)}{list.currentData?.Total===0&&<p className="rounded-xl border p-4 text-muted-foreground">{pickLocaleText(locale,'لم تصدر لك شهادات بعد.','No certificates issued yet.','Er zijn nog geen certificaten uitgegeven.')}</p>}{!!list.currentData&&list.currentData.Total>5&&<Pagination page={page} pageSize={5} total={list.currentData.Total} onPageChange={setPage} disabled={list.isFetching}/>}</section>
        <Link href="/verify-certificate" className="text-sm text-primary underline">{pickLocaleText(locale,'التحقق من شهادة','Verify a certificate','Een certificaat verifiëren')}</Link>
      </>}
    </>}
  </main>;
}
function IssuePanel({stageId,trackId,categories,onIssued}:{stageId:number;trackId?:number|null;categories:{CategoryId:number;NameAr:string;NameEn:string;NameNl?:string|null}[];onIssued:()=>void}){
  const locale=useLocale();const [choice,setChoice]=useState('');
  const [issue,state]=useIssueCertificateMutation();const [notice,setNotice]=useState('');
  const scope:CertificateScope={StageId:stageId,TrackId:trackId,CategoryId:choice==='track'?null:Number(choice)||null};
  const allowed=choice==='track'?!!trackId:categories.some(c=>String(c.CategoryId)===choice);
  const e=useGetCertificateEligibilityQuery(scope,{skip:!allowed,refetchOnMountOrArgChange:true});
  async function create(){if(!allowed||e.isError||!e.currentData?.Eligible||state.isLoading||e.isFetching)return;setNotice('');try{await issue(scope).unwrap();onIssued();setChoice('');setNotice(pickLocaleText(locale,'تم إصدار الشهادة وحفظها.','Certificate issued and saved.','Het certificaat is uitgegeven en opgeslagen.'))}catch{setNotice(pickLocaleText(locale,'تعذّر الإصدار. تحقق من الشروط مجدداً.','Issue failed. Check eligibility again.','Uitgifte mislukt. Controleer de voorwaarden opnieuw.'));void e.refetch();}}
  return <section data-certificate-eligibility className={`${studio.panel} space-y-4`}>
    <h2 className="font-bold">{pickLocaleText(locale,'استحقاق شهادة جديدة','New certificate eligibility','Voorwaarden voor een nieuw certificaat')}</h2>
    <p className="text-sm text-muted-foreground">{pickLocaleText(locale,'أكمل جميع مسائل النطاق المعتمد وأثبت الحل المستقل في كل مهارة.','Complete every problem in the approved scope and demonstrate independent solving in every skill.','Voltooi alle opgaven in het goedgekeurde bereik en los elke vaardigheid zelfstandig op.')}</p>
    <label className="flex flex-wrap items-center gap-3">{pickLocaleText(locale,'النطاق','Scope','Bereik')}<select className="rounded-xl border bg-background p-2" value={choice} disabled={state.isLoading} onChange={ev=>{setChoice(ev.target.value);setNotice('')}}><option value="">{pickLocaleText(locale,'اختر','Choose','Kiezen')}</option>{trackId&&<option value="track">{pickLocaleText(locale,'الصف أو المساق الكامل','Entire grade or course','Volledig leerjaar of volledige cursus')}</option>}{categories.map(c=><option key={c.CategoryId} value={c.CategoryId}>{pickLocalizedField(locale,{ar:c.NameAr,en:c.NameEn,nl:c.NameNl})}</option>)}</select></label>
    {allowed&&e.isFetching?<p role="status">{pickLocaleText(locale,'جارٍ التحقق…','Checking…','Controleren…')}</p>:allowed&&e.isError?<button onClick={()=>void e.refetch()}>{pickLocaleText(locale,'إعادة التحقق','Check again','Opnieuw controleren')}</button>:allowed&&e.currentData&&<div className={studio.eligibility}>
      <p>{pickLocaleText(locale,'المسائل المكتملة','Completed problems','Voltooide opgaven')}: {e.currentData.SolvedProblems} / {e.currentData.TotalProblems}</p><p>{pickLocaleText(locale,'المهارات المستقلة','Independent skills','Zelfstandige vaardigheden')}: {e.currentData.IndependentSkills} / {e.currentData.RequiredSkills}</p>
      {!e.currentData.CatalogReady&&<p>{pickLocaleText(locale,'محتوى هذا النطاق لم يستوف شروط إصدار الشهادة.','This scope has not met certificate catalog requirements.','Dit bereik voldoet nog niet aan de catalogusvoorwaarden voor een certificaat.')}</p>}
      <button disabled={!e.currentData.Eligible||state.isLoading} onClick={()=>void create()} className="rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground disabled:opacity-50">{pickLocaleText(locale,'إصدار الشهادة','Issue certificate','Certificaat uitgeven')}</button>
    </div>}
    {notice&&<p role="status">{notice}</p>}
  </section>;
}
function CertificateCard({c}:{c:CertificateRecord}){
  const locale=useLocale();
  const ar=locale==='ar';
  const [download,state]=useDownloadCertificateMutation();
  const fileProgress=useFileProgress();
  const [error,setError]=useState(false);
  const [preview,setPreview]=useState<{url:string;filename:string}|null>(null);
  const busy=useRef(false),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview.url);},[preview]);
  async function openPdf(){
    if(busy.current)return;
    busy.current=true;
    setError(false);
    const lang=ar?'ar':'en';
    await fileProgress.run(async()=>{
      const blob=await download({Id:c.Id,Lang:lang}).unwrap();
      if(blob.type!=='application/pdf'||(await blob.slice(0,5).text())!=='%PDF-')throw Error('Invalid PDF');
      if(mounted.current)setPreview({url:URL.createObjectURL(blob),filename:'mathsuper-certificate-'+c.Id+'-'+lang+'.pdf'});
    },true);
    busy.current=false;
  }
  return <article className={`${studio.certificate} space-y-3`}>{fileProgress.modal}<div className="flex items-center gap-3"><span className={studio.seal}><Award className="h-7 w-7" aria-hidden="true"/></span><div className="min-w-0 break-words"><h3 className="font-bold">{pickLocalizedField(locale,{ar:c.TitleAr,en:c.TitleEn,nl:(c as {TitleNl?:string|null}).TitleNl})}</h3><p className="text-sm text-muted-foreground">{c.StudentName} · {new Date(c.IssuedAtUtc).toLocaleDateString(getIntlLocale(locale))}</p></div></div>
    <p className="text-sm">{pickLocaleText(locale,'رمز التحقق','Verification code','Verificatiecode')}: <code dir="ltr" className="break-all">{c.VerificationCode}</code></p>
    <button disabled={state.isLoading} onClick={()=>void openPdf()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#991B1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50"><Download className="h-4 w-4"/>{pickLocaleText(locale,'معاينة الشهادة PDF','Preview certificate PDF','Certificaat-PDF bekijken')}</button>
    {state.isLoading&&<div role="status"><MathWorldLoading inline message={pickLocaleText(locale,'جاري تجهيز الملف…','Preparing your file…','Bestand voorbereiden…')}/></div>}
    {error&&<p role="alert">{pickLocaleText(locale,'تعذّر تنزيل الشهادة.','Certificate download failed.','Downloaden van het certificaat mislukt.')}</p>}
    <Dialog open={!!preview} onOpenChange={open=>{if(!open)setPreview(null);}}>
      <DialogContent className="max-w-4xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{pickLocaleText(locale,'معاينة الشهادة','Certificate preview','Certificaatvoorbeeld')}</DialogTitle></DialogHeader>
        {preview&&<><iframe title={pickLocaleText(locale,'معاينة الشهادة PDF','PDF certificate preview','PDF-certificaatvoorbeeld')} src={preview.url} className="h-[55dvh] w-full rounded-xl border bg-muted"/>
          <div className="flex flex-wrap gap-2">
            <a className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#991B1B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50" href={preview.url} download={preview.filename}><Download className="h-4 w-4"/>{pickLocaleText(locale,'تحميل PDF','Download PDF','PDF downloaden')}</a>
            <a className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#475569] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#334155] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50" href={preview.url} target="_blank" rel="noopener noreferrer"><Printer className="h-4 w-4"/>{pickLocaleText(locale,'فتح للطباعة','Open for printing','Openen om af te drukken')}</a>
          </div><p className="text-xs text-muted-foreground">{pickLocaleText(locale,'استخدم زر الطباعة في قارئ PDF. إذا لم تظهر المعاينة، افتح الملف أو نزّله.','Use the print control in your PDF viewer. If preview is unavailable, open or download the file.','Gebruik de afdrukknop in je PDF-viewer. Als het voorbeeld niet zichtbaar is, open of download het bestand.')}</p>
        </>}
      </DialogContent>
    </Dialog>
  </article>;
}

'use client';
import { BookOpen,Check,Eye,Edit,Trash2 } from 'lucide-react';
import ProblemAuthoringGuide from './ProblemAuthoringGuide';
import {DirectionalArrow} from '@/components/ui/DirectionalNavigation';
import {PopoverConfirm} from '@/components/ui/PopoverConfirm';
import {ProblemTitle} from '@/components/problems/ProblemTitle';
import { getStageAccent } from '@/lib/stageVisuals';
import atlas from '@/components/admin/AdminAtlas.module.css';
import {StaffGridHeader} from '@/components/admin/StaffGridHeader';
import { MathWorldLoading, MathWorldSkeleton } from '@/components/ui/MathWorldLoading';
import {useEffect, useState,useRef} from 'react';
import {LatexToolbarAdvanced} from '@/components/problems/Latextoolbaradvanced';
import {Tooltip,TooltipTrigger,TooltipContent} from '@/components/ui/Tooltip';
import {Pagination} from '@/components/ui/Pagination';
import {useDeleteProblemMutation} from '@/store/api/problemsApi';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from '@/components/ui/Dialog';
import {useLocale} from 'next-intl';
import {HintProposalImport} from './HintProposalImport';
import {SolutionProposalImport} from './SolutionProposalImport';
import {LatexPreview} from '@/components/ui/LatexPreview';
import {parseMathSegments} from '@/lib/mathSegments';
import {useGetPublishedEditorialPreviewQuery,useGetEditorialBankQuery,useAmendEditorialProblemMutation,useGetEditorialDraftsQuery,useGetEditorialDraftQuery,useGetEditorialClassificationQuery,useSaveEditorialDraftMutation,useEditorialActionMutation,type EditorialContent,type EditorialDraft,type Bilingual,type EditorialSolution} from '@/store/api/platformBrandApi';

const input='w-full min-w-0 rounded-xl border bg-background px-3 py-3 text-sm outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20';
const btn='mw-button-standard mw-button-semantic min-h-10 border px-3 py-2 text-sm font-semibold disabled:opacity-50';
const pair=():Bilingual=>({Ar:'',En:''});
const empty=():EditorialContent=>({StageId:0,CategoryId:0,PrimarySkillId:0,SecondarySkillIds:[],TrackIds:[],DifficultyLevel:1,Points:10,Title:pair(),Question:pair(),Options:Array.from({length:4},(_,i)=>({LatexCode:'',IsCorrect:i===0,ErrorType:'',Reason:pair()})),Hints:[pair(),pair()],Solution:{Idea:pair(),FormulaLatex:'',Steps:[pair()],Substitution:pair(),Result:pair(),Unit:pair(),Verification:pair(),CommonError:pair()}});
function youtubeId(value:string):string|null{
  try{
    const u=new URL(value.trim());
    if(u.protocol!=='https:'||u.port||u.username||u.password)return null;
    const id=u.hostname==='youtu.be'?u.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1]:
      ['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)?u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})\/?$/)?.[1]:null;
    return id&&/^[A-Za-z0-9_-]{11}$/.test(id)?id:null;
  }catch{return null;}
}
function stepError(c:EditorialContent,step:number,manual=false,optional=false):string|null {
  const textOk=(v:string,max:number)=>!!v.trim()&&v.trim().length<=max;
  const pairOk=(v:Bilingual,max:number)=>textOk(v.Ar,max)&&textOk(v.En,max);
  const optionalPair=(v:Bilingual,max:number)=>optional&&!v.Ar.trim()&&!v.En.trim()||pairOk(v,max);
  const normalize=(v:string)=>v.trim().replace(/\s+/g,' ').toUpperCase();
  if(step===0) {
    if(!c.StageId||!c.CategoryId||!c.PrimarySkillId||!c.TrackIds.length||c.TrackIds.length>50||new Set(c.TrackIds).size!==c.TrackIds.length)return 'ClassificationRequired';
    if(c.SecondarySkillIds.length>30||c.SecondarySkillIds.includes(c.PrimarySkillId)||new Set(c.SecondarySkillIds).size!==c.SecondarySkillIds.length)return 'InvalidSecondarySkills';
    if(!Number.isInteger(c.DifficultyLevel)||c.DifficultyLevel<1||c.DifficultyLevel>5||!Number.isInteger(c.Points)||c.Points<1||c.Points>100000)return 'InvalidDifficultyOrPoints';
  }
  if(step===1&&((!manual&&!pairOk(c.Title,250))||!pairOk(c.Question,5000)))return 'BilingualQuestionRequired';
  if(step===2){
    if(c.Options.length!==4||c.Options.filter(o=>o.IsCorrect).length!==1||c.Options.some(o=>!textOk(o.LatexCode,3000))||new Set(c.Options.map(o=>normalize(o.LatexCode))).size!==4)return 'FourDistinctOptionsOneCorrect';
    if(!manual&&c.Options.some(o=>!o.IsCorrect&&(!textOk(o.ErrorType,80)||!pairOk(o.Reason,1000))))return 'DistractorReasonsRequired';
  }
  if(step===3){
    const hints=manual?c.Hints.filter(h=>h.Ar.trim()||h.En.trim()):c.Hints;
    if((manual?hints.length>2:hints.length!==2)||!hints.every(h=>pairOk(h,1000))||(hints.length===2&&(normalize(hints[0].Ar)===normalize(hints[1].Ar)||normalize(hints[0].En)===normalize(hints[1].En))))return manual?'OptionalBilingualHintsInvalid':'TwoDistinctBilingualHintsRequired';
  }
  if(step===5&&c.YoutubeSolutionUrl?.trim()&&!youtubeId(c.YoutubeSolutionUrl))return 'InvalidYoutubeSolutionUrl';
  if(step===4){
    const v=c.Solution;
    if(manual){if(!v.ManualExplanation||!pairOk(v.ManualExplanation,12000))return 'StructuredSolutionRequired';return null;}
    if(!(optional&&!v.FormulaLatex.trim()||textOk(v.FormulaLatex,2000))||!v.Steps.length||v.Steps.length>20||![v.Idea,...v.Steps].every(x=>pairOk(x,2000))||![v.Substitution,v.Verification,v.CommonError].every(x=>optionalPair(x,2000))||!pairOk(v.Result,1000)||!optionalPair(v.Unit,200))return 'StructuredSolutionRequired';
  }
  return null;
}
function EditorialGuide({ar}:{ar:boolean}){
  const [open,setOpen]=useState(false);
  return <><button type="button" className={btn+' inline-flex items-center gap-2 text-primary'} onClick={()=>setOpen(true)}><BookOpen className="h-4 w-4"/>{ar?'دليل إضافة المسائل':'Problem authoring guide'}</button><Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-5xl"><DialogHeader><DialogTitle className="sr-only">{ar?'دليل إضافة المسائل':'Problem authoring guide'}</DialogTitle></DialogHeader><ProblemAuthoringGuide/></DialogContent></Dialog></>;
}
const labels:Record<string,[string,string]>={Withdrawn:['مسحوبة','Withdrawn'],Draft:['مسودة','Draft'],NeedsChanges:['تحتاج تعديلات','Needs changes'],PendingReview:['بانتظار المراجعة','Pending review'],Approved:['معتمدة','Approved'],Published:['منشورة','Published']};
const errors:Record<string,[string,string]>={OptionalBilingualHintsInvalid:['التلميح اختياري، وإذا أضفته اكتبه باللغتين. التلميحان يجب أن يكونا مختلفين.','Hints are optional; if entered, use both languages and keep the two hints distinct.'],InvalidYoutubeSolutionUrl:['رابط يوتيوب غير صالح','Invalid YouTube video URL'],SupervisorSubmissionRequired:['يجب أن يرسل المشرف المسألة للمراجعة أولاً','The supervisor must submit the problem first'],AmendmentSourceChanged:['تغيّر المصدر، يجب بدء مراجعة جديدة','Source changed; start a new review'],AmendmentQuestionImmutable:['هذه المراجعة تحافظ على نص السؤال والخيارات والنقاط والفئة','This review preserves question, options, points and category'],AmendmentTrackRemoval:['لا يمكن حذف ارتباط مسار قائم','Existing track links must be preserved'],AmendmentSkillRemoval:['لا يمكن حذف المهارة الحالية أو تغيير الأساسية','Existing skills and primary skill must be preserved'],AmendmentAlreadyOpen:['توجد مراجعة مفتوحة لهذه المسألة','An open review already exists'],ClassificationRequired:['اختر المرحلة والفئة والمهارة والمسار','Choose stage, category, skill and track'],InvalidSecondarySkills:['راجع المهارات المساندة','Check secondary skills'],InvalidDifficultyOrPoints:['راجع الصعوبة والنقاط','Check difficulty and points'],BilingualQuestionRequired:['أكمل العنوان والسؤال باللغتين','Complete bilingual title and question'],FourDistinctOptionsOneCorrect:['أربعة خيارات مختلفة وصحيح واحد','Four distinct options, exactly one correct'],DistractorReasonsRequired:['أكمل نوع وسبب كل خطأ','Complete distractor types and reasons'],TwoDistinctBilingualHintsRequired:['أكمل تلميحين مختلفين باللغتين','Complete two distinct bilingual hints'],StructuredSolutionRequired:['أكمل حقول الحل المطلوبة باللغتين؛ الحقول الاختيارية تُترك فارغة أو تُكتب باللغتين','Complete the required solution fields in both languages; optional fields must be empty or bilingual'],SolutionTooLong:['طريقة الحل طويلة جداً','Solution is too long'],CategoryStageMismatch:['الفئة لا تتبع المرحلة','Category/stage mismatch'],SkillCategoryMismatch:['المهارة لا تتبع الفئة','Skill/category mismatch'],TrackStageMismatch:['المسار لا يتبع المرحلة','Track/stage mismatch'],QuestionAlreadyExists:['السؤال موجود مسبقاً','Question already exists'],EditorialPublicationDisabled:['النشر معطّل حتى اكتمال إصدار الحل الآمن','Publication disabled pending secure solve release'],DraftChangedOrLocked:['المسودة تغيرت أو أصبحت مقفلة','Draft changed or is locked']};
function MathInput({label,value,onChange,dir='ltr',raw=false,disabled=false}:{label:string;value:string;onChange:(v:string)=>void;dir?:'rtl'|'ltr';raw?:boolean;disabled?:boolean}){
  const ar=useLocale()==='ar';const ref=useRef<HTMLTextAreaElement>(null);
  return <div className="min-w-0 space-y-2 rounded-xl border bg-background/60 p-2">
    {!disabled&&<details className="rounded-lg bg-muted/50 p-2"><summary className="cursor-pointer text-sm font-semibold text-primary">{ar?'لوحة أدوات الرياضيات':'Math toolbar'}</summary><LatexToolbarAdvanced textareaRef={ref} compact wrapInlineMath={!raw} onValueChange={onChange}/></details>}
    <textarea ref={ref} aria-label={label} dir={dir} placeholder={raw?'\\frac{2}{3}':dir==='rtl'?'مثال: احسب $2+3$':'Example: Calculate $2+3$'} className={input} rows={3} disabled={disabled} value={value} onChange={e=>onChange(e.target.value)}/>
    {value.trim()&&<div className="min-w-0 overflow-x-auto rounded-lg border border-border/60 bg-card p-2" dir={dir}><span className="mb-1 block text-xs text-muted-foreground">{ar?'معاينة':'Preview'}</span>{raw?<LatexPreview latex={value}/>:<MathPreview value={value}/>}</div>}
  </div>;
}
function PairField({label,value,onChange,disabled=false,math=false}:{label:string;value:Bilingual;onChange:(p:Bilingual)=>void;disabled?:boolean;math?:boolean}){
  return <fieldset disabled={disabled} className="min-w-0 space-y-2"><legend className="text-sm font-semibold">{label}</legend><div className="grid min-w-0 gap-3 sm:grid-cols-2">{(['Ar','En'] as const).map(lang=>math?<MathInput key={lang} label={label+' '+lang.toUpperCase()} dir={lang==='Ar'?'rtl':'ltr'} disabled={disabled} value={value[lang]} onChange={v=>onChange({...value,[lang]:v})}/>:<textarea key={lang} aria-label={label+' '+lang.toUpperCase()} dir={lang==='Ar'?'rtl':'ltr'} placeholder={lang==='Ar'?'مثال: جمع عددين صحيحين':'Example: Adding two integers'} className={input} value={value[lang]} onChange={e=>onChange({...value,[lang]:e.target.value})}/>)}</div></fieldset>;
}
function MathPreview({value}:{value:string}) {
  return <div className="whitespace-pre-wrap break-words">{parseMathSegments(value).map((p,i)=>p.type==='text'?<span key={i}>{p.value}</span>:<LatexPreview key={i} latex={p.value} block={p.type==='block'}/>)}</div>;
}
function Wizard({initial,initialStage=0,initialCategory=0,initialTrack=0,admin,canSubmit,reviewOnly=false,onSaved,onClose}:{initial?:EditorialDraft;initialStage?:number;initialCategory?:number;initialTrack?:number;admin:boolean;canSubmit:boolean;reviewOnly?:boolean;onSaved:(id:number)=>void;onClose:()=>void}){
  const ar=useLocale()==='ar';const [draft,setDraft]=useState(initial);const [content,setContent]=useState<EditorialContent>(()=>{const base={...empty(),StageId:initialStage,CategoryId:initialCategory,TrackIds:initialTrack?[initialTrack]:[]};if(admin&&!reviewOnly&&!initial)base.Solution.ManualExplanation=pair();const p=initial?.Content;return p?{...base,...p,Title:p.Title??base.Title,Question:p.Question??base.Question,Options:p.Options?.length===4?p.Options.map(o=>({...o,Reason:o.Reason??pair()})):base.Options,Hints:Array.isArray(p.Hints)?[p.Hints[0]??pair(),p.Hints[1]??pair()]:base.Hints,Solution:p.Solution?{...base.Solution,...p.Solution,Idea:p.Solution.Idea??base.Solution.Idea,Steps:p.Solution.Steps??base.Solution.Steps,Substitution:p.Solution.Substitution??base.Solution.Substitution,Result:p.Solution.Result??base.Solution.Result,Unit:p.Solution.Unit??base.Solution.Unit,Verification:p.Solution.Verification??base.Solution.Verification,CommonError:p.Solution.CommonError??base.Solution.CommonError}:base.Solution,TrackIds:p.TrackIds??[],SecondarySkillIds:p.SecondarySkillIds??[]}:base;});
  const [step,setStep]=useState(0);const [previewLanguage,setPreviewLanguage]=useState<'ar'|'en'>(ar?'ar':'en');const previewInArabic=previewLanguage==='ar';const [note,setNote]=useState('');const [message,setMessage]=useState('');const [error,setError]=useState<string[]>([]);const [dirty,setDirty]=useState(false);
  const [save,{isLoading:saving}]=useSaveEditorialDraftMutation();const [action,{isLoading:acting}]=useEditorialActionMutation();
  const inventory=useGetEditorialClassificationQuery(content.StageId);
  const amendment=!!draft?.SourceProblemId;
  const [processing,setProcessing]=useState(false);
  const [closeOpen,setCloseOpen]=useState(false);const [reasonAction,setReasonAction]=useState<'reject'|'withdraw'|null>(null);const [reason,setReason]=useState('');
  const manual=admin&&!reviewOnly&&content.Solution.ManualExplanation!=null;
  const optional=!draft||draft.AllowOptionalSolutionFields===true;
  const busy=saving||acting||processing;const editable=reviewOnly?!!draft&&['PendingReview','Approved'].includes(draft.Status):!draft||['Draft','NeedsChanges'].includes(draft.Status);const disabled=!editable||busy;
  const steps=ar?['التصنيف','السؤال','الخيارات','التلميحات','طريقة الحل','فيديو الشرح','المعاينة والمراجعة']:['Classification','Question','Options','Hints','Solution','Explanation video','Preview and review'];
  function patch(p:Partial<EditorialContent>){setContent(c=>({...c,...p}));setDirty(true);setMessage('');}
  function patchSolution(p:Partial<EditorialSolution>){patch({Solution:{...content.Solution,...p}});}
  function flexibleExplanation():Bilingual {
    const v=content.Solution;
    if(v.ManualExplanation)return v.ManualExplanation;
    function flatten(lang:'Ar'|'En'){
      const formula=v.FormulaLatex.trim();
      const result=[v.Result[lang],v.Unit[lang]].filter(Boolean).join(' ');
      return [v.Idea[lang],formula?'$'+formula+'$':'',...v.Steps.map((step,i)=>(step[lang].trim()?String(i+1)+'. '+step[lang]:'')),v.Substitution[lang],result,v.Verification[lang],v.CommonError[lang]].filter(x=>x.trim()).join('\n\n');
    }
    const flat={Ar:flatten('Ar'),En:flatten('En')};
    return flat.Ar.trim()||flat.En.trim()?flat:{Ar:initial?.LegacySolutionAr??'',En:initial?.LegacySolutionEn??''};
  }
  function failure(e:unknown){
    const data=(e as {data?:{Message?:string;message?:string;Errors?:string[];errors?:string[]|Record<string,string[]>}})?.data;
    const details=data?.Errors??data?.errors;
    const codes=Array.isArray(details)?details:details?.validation??[data?.Message??data?.message??(ar?'تعذّر تنفيذ العملية. حاول مجدداً.':'Request failed. Try again.')];
    setError(codes.map(c=>errors[c]?.[ar?0:1]??c));
  }
  function payload():EditorialContent {
    if(!manual)return content;
    const title=(lang:'Ar'|'En')=>content.Title[lang].trim()||(content.Question[lang].trim().length<=250?content.Question[lang].trim():lang==='Ar'?'مسألة تدريبية':'Practice problem');
    return {...content,Title:{Ar:title('Ar'),En:title('En')},Hints:content.Hints.filter(h=>h.Ar.trim()||h.En.trim())};
  }
  async function store(){setError([]);setMessage('');try{const d=await save({id:draft?.Id,Revision:draft?.Revision??0,Content:payload()}).unwrap();setDraft(d);setDirty(false);setMessage(ar?'تم حفظ المسودة':'Draft saved');onSaved(d.Id);return d;}catch(e){failure(e);return null;}}
  async function completeProblem(){
    if(busy||!canSubmit||step!==6||(reviewOnly&&(!draft||!['PendingReview','Approved'].includes(draft.Status))))return;
    for(let i=0;i<6;i++){const code=stepError(content,i,manual,optional);if(code){setStep(i);setError([errors[code]?.[ar?0:1]??code]);return;}}
    setProcessing(true);setError([]);setMessage('');
    try{
      let current=draft;
      if(!current||dirty){const saved=await store();if(!saved)return;current=saved;}
      if(!current)return;
      if(admin&&['Draft','NeedsChanges','PendingReview','Approved'].includes(current.Status)){
        current=await action({id:current.Id,Revision:current.Revision,action:'publish',DirectApproval:true,Confirm:true,Note:note.trim()||(ar?'نشر مباشر بواسطة الأدمن':'Published directly by administrator')}).unwrap();setDraft(current);onSaved(current.Id);
      }else if(!admin&&['Draft','NeedsChanges'].includes(current.Status)){
        current=await action({id:current.Id,Revision:current.Revision,action:'submit'}).unwrap();setDraft(current);onSaved(current.Id);
      }
      if(current.Status!==(admin?'Published':'PendingReview'))throw Error('UnexpectedEditorialStatus');
      setMessage(admin?(ar?'تم نشر المسألة بنجاح':'Problem published'):(ar?'تم إرسال المسألة للموافقة':'Problem submitted for approval'));setNote('');
    }catch(e){failure(e);}finally{setProcessing(false);}
  }
  function nextStep(){
    if(editable){const code=stepError(content,step,manual,optional);if(code){setError([errors[code]?.[ar?0:1]??code]);return;}}
    setError([]);setStep(i=>Math.min(6,i+1));
  }
  async function returnForChanges(reason:string){
    if(!draft||!admin||!reviewOnly||busy||step!==6)return;
    if(!reason?.trim())return;
    try{const updated=await action({id:draft.Id,Revision:draft.Revision,action:'review',Confirm:false,Note:reason.trim()}).unwrap();setDraft(updated);onSaved(updated.Id);setMessage(ar?'أعيدت المسألة للمشرف مع سبب الرفض':'Returned to the supervisor with feedback');}catch(e){failure(e);}
  }
  const pick=(id:number,arr:number[])=>arr.includes(id)?arr.filter(x=>x!==id):[...arr,id];
  const n=(x:{NameAr:string;NameEn:string})=>ar?x.NameAr:x.NameEn;
  const showPair=(p:Bilingual)=>previewInArabic?p.Ar:p.En;
  const close=()=>{if(dirty)setCloseOpen(true);else onClose();};
  function askReason(kind:'reject'|'withdraw'){setReason('');setReasonAction(kind);}
  return <section data-editorial-wizard className={`${atlas.editor} space-y-4`}>
    <div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl font-bold">{draft?'#'+draft.Id:ar?'مسألة جديدة':'New problem'} · {labels[draft?.Status??'Draft']?.[ar?0:1]}</h2><button className={btn} onClick={close}>{ar?'إغلاق':'Close'}</button></div>
    {amendment&&<aside className="rounded-xl border p-3 text-sm space-y-2"><p className="font-bold">{ar?'مراجعة المسألة المنشورة':'Review existing problem'} #{draft?.SourceProblemId}</p><p>{ar?'تبقى المسألة ومعرفات خياراتها وتاريخ الطالب كما هي. يمكنك تحسين الشرح والتلميحات وإضافة روابط تصنيف معتمدة، دون تغيير السؤال أو الإجابة.':'The original problem, option IDs and learner history remain unchanged. Improve the explanation and hints and add reviewed links without changing the question or answer.'}</p><details><summary className="cursor-pointer">{ar?'الحل السابق للمقارنة':'Previous solution for comparison'}</summary><MathPreview value={(ar?draft?.LegacySolutionAr:draft?.LegacySolutionEn)??''}/></details></aside>}
    {draft?.ReviewNote&&<p className="rounded-xl border p-3 text-sm">{ar?'ملاحظة المراجع: ':'Review note: '}{draft.ReviewNote}</p>}
    <nav className={atlas.editorSteps} aria-label={ar?'خطوات المحرر':'Editor steps'}><p className="mb-3 text-sm font-semibold text-muted-foreground">{ar?'الخطوة':'Step'} {step+1} / {steps.length}</p><ol>{steps.map((label,i)=><li key={i}><button type="button" className={'flex w-full flex-col items-center gap-2 rounded-lg px-1 py-2 text-center text-xs font-semibold '+(step===i?'bg-primary/10 text-primary':i<step?'text-emerald-700 dark:text-emerald-300':'text-muted-foreground')} aria-current={step===i?'step':undefined} disabled={busy||i>step} onClick={()=>{setError([]);setStep(i)}}><span className={'grid h-8 w-8 place-items-center rounded-full border '+(step===i?'border-primary':i<step?'border-emerald-500':'border-border')}>{i<step?<Check className="h-4 w-4"/>:i+1}</span>{label}</button></li>)}</ol><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{width:((step+1)/steps.length*100)+'%'}}/></div></nav><h3 className="text-lg font-bold">{steps[step]}</h3>
    <fieldset disabled={disabled} className="space-y-5 rounded-2xl border border-border/70 bg-card p-4 sm:p-6">
      {step===0&&<>
        {inventory.isError&&<p role="alert">{ar?'تعذّر تحميل التصنيف':'Could not load classification'}</p>}
        <label className="block text-sm">{ar?'المرحلة':'Stage'}<select className={input} disabled={amendment||(admin&&!!initialStage)} value={content.StageId} onChange={e=>patch({StageId:Number(e.target.value),CategoryId:0,PrimarySkillId:0,SecondarySkillIds:[],TrackIds:[]})}><option value={0}>—</option>{inventory.data?.Stages.map(x=><option key={x.Id} value={x.Id}>{n(x)}</option>)}</select></label>
        <fieldset><legend className="text-sm font-semibold">{ar?'الصفوف والمستويات':'Grades and levels'}</legend><div className="grid gap-2 sm:grid-cols-2">{inventory.currentData?.Tracks.map(x=><label className="flex items-center gap-2 text-sm" key={x.Id}><input type="checkbox" disabled={(amendment&&!!initial?.Content.TrackIds?.includes(x.Id))||(admin&&!!initialTrack&&x.Id===initialTrack)} checked={content.TrackIds.includes(x.Id)} onChange={()=>patch({TrackIds:pick(x.Id,content.TrackIds)})}/>{n(x)}</label>)}</div></fieldset>
        <label className="block text-sm">{ar?'الفئة':'Category'}<select className={input} disabled={amendment||(admin&&!!initialCategory)} value={content.CategoryId} onChange={e=>patch({CategoryId:Number(e.target.value),PrimarySkillId:0,SecondarySkillIds:[]})}><option value={0}>—</option>{inventory.currentData?.Categories.map(x=><option key={x.Id} value={x.Id}>{n(x)}</option>)}</select></label>
        <label className="block text-sm">{ar?'المهارة الأساسية':'Primary skill'}<select className={input} disabled={amendment&&!!initial?.Content.PrimarySkillId} value={content.PrimarySkillId} onChange={e=>patch({PrimarySkillId:Number(e.target.value),SecondarySkillIds:content.SecondarySkillIds.filter(x=>x!==Number(e.target.value))})}><option value={0}>—</option>{inventory.currentData?.Skills.filter(x=>x.CategoryId===content.CategoryId).map(x=><option key={x.Id} value={x.Id}>{n(x)}</option>)}</select></label>
        <fieldset><legend className="text-sm font-semibold">{ar?'المهارات المساندة':'Secondary skills'}</legend>{inventory.currentData?.Skills.filter(x=>x.CategoryId===content.CategoryId&&x.Id!==content.PrimarySkillId).map(x=><label className="flex items-center gap-2 text-sm" key={x.Id}><input type="checkbox" disabled={amendment&&!!initial?.Content.SecondarySkillIds?.includes(x.Id)} checked={content.SecondarySkillIds.includes(x.Id)} onChange={()=>patch({SecondarySkillIds:pick(x.Id,content.SecondarySkillIds)})}/>{n(x)}</label>)}</fieldset>
        <div className="grid gap-2 sm:grid-cols-2"><label>{ar?'الصعوبة':'Difficulty'}<select className={input} disabled={amendment} value={content.DifficultyLevel} onChange={e=>{const level=Number(e.target.value);patch({DifficultyLevel:level,Points:level*10})}}>{[1,2,3,4,5].map(x=><option key={x} value={x}>{x}</option>)}</select></label><label>{ar?'النقاط':'Points'}<input type="number" min={1} max={100000} className={input} disabled={amendment} value={content.Points} onChange={e=>patch({Points:Number(e.target.value)})}/></label></div>
      </>}
      {step===1&&<>{!manual&&<PairField label={ar?'العنوان':'Title'} value={content.Title} onChange={v=>patch({Title:v})}/>}<PairField label={ar?'السؤال (يدعم LaTeX بين علامتي الدولار)':'Question (LaTeX between dollar signs)'} math disabled={amendment} value={content.Question} onChange={v=>patch({Question:v})}/><div className="rounded-xl border bg-background p-3"><p className="mb-2 text-sm font-semibold">{ar?'معاينة السؤال':'Question preview'}</p>{!manual&&<ProblemTitle text={showPair(content.Title)}/>}<MathPreview value={showPair(content.Question)}/></div></>}
      {step===2&&content.Options.map((o,i)=><div className={'space-y-3 rounded-xl border p-4 '+(o.IsCorrect?'border-emerald-500/60 bg-emerald-500/5':'bg-background/50')} key={i}><label className="flex items-center gap-2 font-semibold"><input type="radio" name="correct-option" disabled={amendment} checked={o.IsCorrect} onChange={()=>patch({Options:content.Options.map((x,j)=>({...x,IsCorrect:j===i}))})}/>{ar?'الخيار الصحيح':'Correct option'} {i+1}</label><MathInput label={(ar?'الخيار':'Option')+' '+(i+1)} raw disabled={amendment} value={o.LatexCode} onChange={v=>patch({Options:content.Options.map((x,j)=>j===i?{...x,LatexCode:v}:x)})}/>{!o.IsCorrect&&<details open={!manual} className="space-y-2 rounded-lg border p-3"><summary className="cursor-pointer text-sm font-semibold">{ar?'تفاصيل الخطأ':'Distractor details'}{manual?(ar?' (اختياري)':' (optional)'):''}</summary><label className="block text-sm">{ar?'نوع الخطأ':'Error type'}<input className={input} placeholder={ar?'مثال: خطأ في إشارة السالب':'Example: incorrect sign'} value={o.ErrorType} onChange={e=>patch({Options:content.Options.map((x,j)=>j===i?{...x,ErrorType:e.target.value}:x)})}/></label><PairField label={ar?'سبب الخطأ':'Reason'} value={o.Reason} onChange={v=>patch({Options:content.Options.map((x,j)=>j===i?{...x,Reason:v}:x)})}/></details>}</div>)}
      {step===3&&<>
        {editable && draft?.SourceProblemId && content.Hints.every(h => !h?.Ar?.trim() && !h?.En?.trim()) ?
          <HintProposalImport key={draft.Id} ar={ar} problemId={draft.SourceProblemId} question={content.Question}
            onApply={Hints => patch({Hints})}/> : null}
        <p className="text-sm text-muted-foreground">{manual?(ar?'التلميحات اختيارية. لا تكتب الإجابة النهائية ضمنها.':'Hints are optional. Do not reveal the answer.'):ar?'لا تكتب الإجابة النهائية ضمن التلميحات.':'Do not reveal the final answer in hints.'}</p>{content.Hints.map((h,i)=>{const field=<PairField key={i} math label={i===0?(ar?'تلميح':'Hint'):(ar?'تلميح إضافي':'Additional hint')} value={h} onChange={v=>patch({Hints:content.Hints.map((x,j)=>j===i?v:x)})}/>;return manual&&i===1?<details key={i} open={!!(h.Ar.trim()||h.En.trim())} className="rounded-xl border p-3"><summary className="cursor-pointer text-sm font-semibold">{ar?'تلميح إضافي (اختياري)':'Additional hint (optional)'}</summary>{field}</details>:field;})}</>}
      {step===4&&<>
        {admin&&!reviewOnly&&!manual&&(!initial||initial.SourceProblemId)&&<button type="button" className={btn} onClick={()=>patchSolution({ManualExplanation:flexibleExplanation(),Steps:[]})}>{ar?'تحويل الحل الحالي إلى نص ومعادلات':'Convert existing solution to text and equations'}</button>}
        {manual&&content.Solution.ManualExplanation?<PairField math label={ar?'الحل التفصيلي (نص ومعادلات)':'Detailed solution (text and equations)'} value={content.Solution.ManualExplanation} onChange={v=>patchSolution({ManualExplanation:v})}/>:<>
        {editable&&draft?.SourceProblemId&&content.Options.filter(o=>o.IsCorrect).length===1&&
          !content.Solution.Idea.Ar.trim()&&!content.Solution.Idea.En.trim()&&
          content.Solution.Steps.every(s=>!s.Ar.trim()&&!s.En.trim())&&
          <SolutionProposalImport key={draft.Id} ar={ar} source={{problemId:draft.SourceProblemId,stageId:content.StageId,question:content.Question,
            legacy:{Ar:draft.LegacySolutionAr??'',En:draft.LegacySolutionEn??''},correctOption:content.Options.find(o=>o.IsCorrect)!.LatexCode}}
            onApply={p=>patchSolution(p)}/>}
        <PairField math label={ar?'الفكرة والقانون':'Idea and rule'} value={content.Solution.Idea} onChange={v=>patchSolution({Idea:v})}/><MathInput label={(ar?'صيغة القانون LaTeX':'Formula LaTeX')+(optional?(ar?' (اختياري)':' (optional)'):'')} raw value={content.Solution.FormulaLatex} onChange={v=>patchSolution({FormulaLatex:v})}/>
        {content.Solution.Steps.map((v,i)=><div key={i} className="rounded-xl border p-3 space-y-2"><PairField math label={(ar?'الخطوة ':'Step ')+(i+1)} value={v} onChange={p=>patchSolution({Steps:content.Solution.Steps.map((x,j)=>j===i?p:x)})}/><div className="flex flex-wrap gap-2">{[-1,1].map(d=><button type="button" key={d} className={btn} disabled={i+d<0||i+d>=content.Solution.Steps.length} onClick={()=>{const a=[...content.Solution.Steps];[a[i],a[i+d]]=[a[i+d],a[i]];patchSolution({Steps:a});}}>{d<0?(ar?'للأعلى':'Move up'):(ar?'للأسفل':'Move down')}</button>)}<button className={btn} type="button" disabled={content.Solution.Steps.length===1} onClick={()=>patchSolution({Steps:content.Solution.Steps.filter((_,j)=>i!==j)})}>{ar?'حذف':'Remove'}</button></div></div>)}
        <button type="button" className={btn} disabled={content.Solution.Steps.length>=20} onClick={()=>patchSolution({Steps:[...content.Solution.Steps,pair()]})}>{ar?'إضافة خطوة':'Add step'}</button>
        {([['Substitution','التعويض','Substitution'],['Result','النتيجة','Result'],['Unit','الوحدة (بلا وحدة إن لم تنطبق)','Unit (unitless if not applicable)'],['Verification','التحقق','Verification'],['CommonError','الخطأ الشائع','Common error']] as const).map(([key,a,b])=><PairField math key={key} label={(ar?a:b)+(optional&&key!=='Result'?(ar?' (اختياري)':' (optional)'):'')} value={content.Solution[key]} onChange={v=>patchSolution({[key]:v})}/>)}</>}

      </>}
      {step===5&&<div className="space-y-3 rounded-xl border bg-card p-4">
        <label className="block text-sm font-semibold">{ar?'رابط فيديو يوتيوب (اختياري)':'YouTube solution URL (optional)'}<input type="url" dir="ltr" className={input} maxLength={2048} placeholder="https://www.youtube.com/watch?v=..." value={content.YoutubeSolutionUrl??''} onChange={e=>patch({YoutubeSolutionUrl:e.target.value})}/></label>
        {content.YoutubeSolutionUrl?.trim()&&!youtubeId(content.YoutubeSolutionUrl)&&<p className="text-sm text-destructive">{ar?'أدخل رابط فيديو YouTube صالحاً':'Enter a valid YouTube video URL'}</p>}
        {youtubeId(content.YoutubeSolutionUrl??'')&&<div className="max-w-xl space-y-2"><iframe key={youtubeId(content.YoutubeSolutionUrl??'')} title={ar?'معاينة فيديو الشرح':'Explanation video preview'} src={'https://www.youtube-nocookie.com/embed/'+youtubeId(content.YoutubeSolutionUrl??'')} className="aspect-video w-full rounded-xl border" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/><a className="text-sm text-primary underline" href={'https://www.youtube.com/watch?v='+youtubeId(content.YoutubeSolutionUrl??'')} target="_blank" rel="noreferrer">{ar?'فتح الفيديو في يوتيوب':'Open video on YouTube'}</a></div>}
      </div>}
    </fieldset>
    {step===6&&<div className="space-y-3 rounded-xl border p-4"><div className="flex flex-wrap gap-2" role="group" aria-label={ar?'لغة المعاينة':'Preview language'}>{(['ar','en'] as const).map(lang=><button key={lang} type="button" aria-pressed={previewLanguage===lang} onClick={()=>setPreviewLanguage(lang)} className={btn+(previewLanguage===lang?' border-primary bg-primary/10 text-primary':'')}>{lang==='ar'?'العربية':'English'}</button>)}</div><div lang={previewLanguage} dir={previewInArabic?'rtl':'ltr'} className="space-y-3"><MathPreview value={showPair(content.Question)}/>{content.Options.map((o,i)=><div className="rounded-lg border p-2" key={i}><LatexPreview latex={o.LatexCode}/>{o.IsCorrect&&<span className="ms-2 font-semibold text-emerald-600">{previewInArabic?'صحيح':'Correct'}</span>}{!o.IsCorrect&&<p className="text-sm">{o.ErrorType} · {showPair(o.Reason)}</p>}</div>)}<h4 className="font-bold">{previewInArabic?'التلميحات (معاينة إدارية فقط)':'Hints (editorial preview only)'}</h4>{content.Hints.map((h,i)=><MathPreview key={i} value={showPair(h)}/>)}<h4 className="font-bold">{previewInArabic?'طريقة الحل':'Solution'}</h4>{content.Solution.ManualExplanation&&showPair(content.Solution.ManualExplanation).trim()?<MathPreview value={showPair(content.Solution.ManualExplanation)}/>:<><MathPreview value={showPair(content.Solution.Idea)}/>{content.Solution.FormulaLatex.trim()&&<LatexPreview latex={content.Solution.FormulaLatex} block/>}{content.Solution.Steps.map((x,i)=><div key={i}>{i+1}. <MathPreview value={showPair(x)}/></div>)}{[content.Solution.Substitution,content.Solution.Result,content.Solution.Unit,content.Solution.Verification,content.Solution.CommonError].map((p,i)=><MathPreview key={i} value={showPair(p)}/>)}</> }</div></div>}
    <div className="flex flex-wrap gap-2"><button className={btn+' inline-flex items-center gap-2'} disabled={step===0||busy} onClick={()=>setStep(i=>i-1)}><DirectionalArrow direction="back" className="h-4 w-4"/>{ar?'السابق':'Previous'}</button>{step<6&&<button className={btn+' mw-button-primary text-white inline-flex items-center gap-2 ms-auto'} disabled={busy} onClick={nextStep}>{ar?'التالي':'Next'}<DirectionalArrow direction="forward" className="h-4 w-4"/></button>}{!admin&&editable&&<button className={btn} disabled={busy||(!dirty&&!!draft)} onClick={()=>void store()}>{saving?(ar?'جارٍ الحفظ…':'Saving…'):(ar?'حفظ للمتابعة لاحقاً':'Save for later')}</button>}{step===6&&editable&&canSubmit&&<button className={btn+' mw-button-primary text-white'} disabled={busy} onClick={()=>void completeProblem()}>{admin?(ar?'حفظ ونشر':'Save and publish'):(ar?'إرسال للموافقة':'Submit for approval')}</button>}</div>
    {dirty&&<p className="text-sm text-muted-foreground">{admin?(ar?'احفظ وانشر المسألة مباشرة.':'Save and publish directly.'):(ar?'يمكنك حفظ المسألة للمتابعة لاحقاً، أو إرسالها مباشرة.':'Save for later or submit directly.')}</p>}
    {step===6&&admin&&!editable&&draft&&['PendingReview','Approved'].includes(draft.Status)&&<button className={btn+' mw-button-primary text-white'} disabled={busy} onClick={()=>void completeProblem()}>{ar?'نشر المسألة':'Publish problem'}</button>}
    {step===6&&admin&&reviewOnly&&draft&&['PendingReview','Approved'].includes(draft.Status)&&<button className={btn+' text-destructive'} disabled={busy} onClick={()=>askReason('reject')}>{ar?'رفض وإعادة للمشرف':'Reject and return'}</button>}
    {draft&&!dirty&&!admin&&editable&&<button className={btn} disabled={busy} onClick={()=>askReason('withdraw')}>{ar?'سحب المسودة':'Withdraw draft'}</button>}
    <Dialog open={closeOpen} onOpenChange={setCloseOpen}><DialogContent><DialogHeader><DialogTitle>{ar?'تغييرات غير محفوظة':'Unsaved changes'}</DialogTitle><DialogDescription>{ar?'إغلاق المحرر دون حفظ التغييرات؟':'Close the editor without saving changes?'}</DialogDescription></DialogHeader><DialogFooter><button className={btn} onClick={()=>setCloseOpen(false)}>{ar?'متابعة التحرير':'Keep editing'}</button><button className={btn+' text-destructive'} onClick={onClose}>{ar?'إغلاق':'Close'}</button></DialogFooter></DialogContent></Dialog>
    <Dialog open={reasonAction!==null} onOpenChange={open=>{if(!open&&!busy)setReasonAction(null)}}><DialogContent><DialogHeader><DialogTitle>{reasonAction==='reject'?(ar?'سبب الرفض أو طلب التعديل':'Reason for rejection or requested changes'):(ar?'سبب سحب المسودة':'Reason for withdrawing draft')}</DialogTitle></DialogHeader><textarea className={input} value={reason} maxLength={2000} onChange={e=>setReason(e.target.value)}/><DialogFooter><button className={btn} onClick={()=>setReasonAction(null)} disabled={busy}>{ar?'إلغاء':'Cancel'}</button><button className={btn+' text-destructive'} disabled={busy||!reason.trim()} onClick={async()=>{if(reasonAction==='reject')await returnForChanges(reason);else if(draft){try{const d=await action({id:draft.Id,action:'withdraw',Revision:draft.Revision,Note:reason.trim()}).unwrap();setDraft(d);onSaved(d.Id)}catch(e){failure(e)}}setReasonAction(null)}}>{ar?'تأكيد':'Confirm'}</button></DialogFooter></DialogContent></Dialog>
    {message&&<p role="status" className="text-sm text-primary">{message}</p>}{error.length>0&&<ul role="alert" className="list-inside list-disc text-sm text-destructive">{error.map((x,i)=><li key={i}>{x}</li>)}</ul>}
  </section>;
}
function Existing({id,...props}:{id:number;admin:boolean;canSubmit:boolean;reviewOnly?:boolean;onSaved:(id:number)=>void;onClose:()=>void}){const {currentData,isError,refetch}=useGetEditorialDraftQuery(id,{refetchOnMountOrArgChange:true});const ar=useLocale()==='ar';if(isError)return <button className={btn} onClick={()=>void refetch()}>{ar?'إعادة المحاولة':'Retry'}</button>;if(!currentData)return <MathWorldLoading/>;return <Wizard key={id} initial={currentData} {...props}/>;}
function BankReview({onOpen,stage,category,track}:{onOpen:(id:number)=>void;stage:number;category:number;track:number}){
  const ar=useLocale()==='ar';const [page,setPage]=useState(1);const [error,setError]=useState('');const [preview,setPreview]=useState<number|null>(null);const [previewLang,setPreviewLang]=useState<'ar'|'en'>(ar?'ar':'en');const previewAr=previewLang==='ar';
  const detail=useGetPublishedEditorialPreviewQuery(preview??0,{skip:preview===null,refetchOnMountOrArgChange:true});const [remove,{isLoading:deleting}]=useDeleteProblemMutation();
  const [search,setSearch]=useState('');const [term,setTerm]=useState('');
  useEffect(()=>{const timer=setTimeout(()=>{setTerm(search.trim());setPage(1);},350);return()=>clearTimeout(timer);},[search]);
  const bank=useGetEditorialBankQuery({page,stageId:stage||undefined,categoryId:category||undefined,trackId:track||undefined,search:term||undefined},{skip:!stage||!track||!category,refetchOnMountOrArgChange:true});
  const [amend,{isLoading}]=useAmendEditorialProblemMutation();
  async function open(id:number){setError('');try{const draft=await amend(id).unwrap();onOpen(draft.Id);}catch(e){const code=(e as {data?:{message?:string}}).data?.message??'';setError(errors[code]?.[ar?0:1]??(ar?'تعذّر فتح محرر المسألة':'Could not open problem editor'));}}
  async function deleteLegacy(id:number){setError('');try{await remove(id).unwrap();await bank.refetch();}catch{setError(ar?'تعذّر الحذف. قد تكون المسألة مرتبطة بمحتوى أو بسجل طالب محمي.':'Deletion failed. The problem may be linked to protected content or learner history.');}}
  return <section className={`${atlas.editor} space-y-3`}>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><input className={input} value={search} maxLength={120} onChange={e=>setSearch(e.target.value)} placeholder={ar?'بحث بالعنوان أو رقم المسألة':'Search title or problem ID'} aria-label={ar?'بحث المسائل':'Search problems'}/></div>
    {bank.isError&&<button className={btn} onClick={()=>void bank.refetch()}>{ar?'إعادة المحاولة':'Retry'}</button>}{bank.isFetching&&(bank.currentData?<MathWorldLoading inline mode="filter"/>:<MathWorldSkeleton kind="table"/>)}
    {bank.currentData&&!bank.isError&&<div className={atlas.contentTable}><table className="mw-workspace-table min-w-[620px] text-sm"><thead><tr><th className="p-3 text-start">ID</th><th className="p-3 text-start">{ar?'المسألة':'Problem'}</th><th className="p-3 text-start">{ar?'الحالة':'Status'}</th><th className="p-3 text-end">{ar?'الإجراء':'Action'}</th></tr></thead><tbody>
      {bank.currentData.Items.map(row=><tr key={row.Id} className="border-b mw-topic-row" style={{'--stage-accent':getStageAccent({Id:row.StageId})} as import('react').CSSProperties}><td className="p-3 tabular-nums text-muted-foreground">#{row.Id}</td><td className="p-3 font-semibold mw-topic-ink"><ProblemTitle text={ar?row.TitleAr:row.TitleEn}/></td><td className="p-3"><span className="inline-flex rounded-lg px-2 py-1 text-xs font-semibold mw-status-active">{ar?'منشورة':'Published'}</span></td><td className="p-3 text-end"><div className="flex flex-wrap justify-end gap-1"><Tooltip><TooltipTrigger asChild><button type="button" className="mw-admin-action mw-action-view p-2" aria-label={ar?'عرض':'View'} onClick={()=>{setPreviewLang(ar?'ar':'en');setPreview(row.Id);}}><Eye className="h-4 w-4"/></button></TooltipTrigger><TooltipContent>{ar?'عرض':'View'}</TooltipContent></Tooltip><Tooltip><TooltipTrigger asChild><button className="mw-admin-action p-2" aria-label={ar?'تعديل':'Edit'} disabled={isLoading||(row.HasOpenReview&&!row.OpenDraftId)} onClick={()=>row.OpenDraftId?onOpen(row.OpenDraftId):void open(row.Id)}><Edit className="h-4 w-4"/></button></TooltipTrigger><TooltipContent>{ar?'تعديل':'Edit'}</TooltipContent></Tooltip>{!row.HasOpenReview&&<PopoverConfirm title={ar?'حذف المسألة':'Delete problem'} description={ar?'أنت على وشك حذف المسألة رقم '+row.Id+'. لا يمكن التراجع عن الحذف.':'You are about to permanently delete problem #'+row.Id+'. This cannot be undone.'} confirmText={ar?'حذف':'Delete'} cancelText={ar?'إلغاء':'Cancel'} isLoading={deleting} onConfirm={()=>deleteLegacy(row.Id)} align="end" side="top" trigger={<button type="button" title={ar?'حذف':'Delete'} aria-label={ar?'حذف':'Delete'} className="mw-admin-action mw-action-delete p-2" disabled={deleting}><Trash2 className="h-4 w-4"/></button>}/>}</div></td></tr>)}
      {!bank.currentData.Items.length&&<tr><td colSpan={4} className="p-6 text-center text-muted-foreground">{ar?'لا توجد مسائل مطابقة':'No matching problems'}</td></tr>}
    </tbody></table></div>}
    {error&&<p role="alert" className="text-destructive">{error}</p>}
    <Dialog open={preview!==null} onOpenChange={open=>{if(!open)setPreview(null);}}><DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{ar?'معاينة المسألة':'Problem preview'} #{preview}</DialogTitle></DialogHeader><div className="flex flex-wrap gap-2" role="group" aria-label={ar?'لغة المعاينة':'Preview language'}>{(['ar','en'] as const).map(lang=><button type="button" key={lang} aria-pressed={previewLang===lang} onClick={()=>setPreviewLang(lang)} className={btn+(previewLang===lang?' border-primary bg-primary/10 text-primary':'')}>{lang==='ar'?'العربية':'English'}</button>)}</div>
      {detail.isFetching?<MathWorldLoading compact/>:detail.isError||!detail.currentData?<p role="alert">{ar?'تعذّر تحميل المسألة':'Could not load problem'}</p>:'QuestionTextAr' in detail.currentData?<div lang={previewLang} dir={previewAr?'rtl':'ltr'} className="space-y-3"><h3 className="font-bold"><ProblemTitle text={previewAr?detail.currentData.TitleAr:detail.currentData.TitleEn}/></h3><MathPreview value={previewAr?detail.currentData.QuestionTextAr:detail.currentData.QuestionTextEn}/>{detail.currentData.Options.map((o,i)=><div key={i} className={'rounded-lg border p-2 '+(o.IsCorrect?'border-emerald-500':'')}><LatexPreview latex={o.LatexCode}/></div>)}<h3 className="font-bold">{previewAr?'التلميحات':'Hints'}</h3>{detail.currentData.Hints.length?detail.currentData.Hints.map((hint,i)=><div key={i} className="rounded-lg border p-2"><MathPreview value={previewAr?hint.Ar:hint.En}/></div>):<p className="text-sm text-muted-foreground">{previewAr?'لا توجد تلميحات منشورة':'No published hints'}</p>}<h3 className="font-bold">{previewAr?'طريقة الحل':'Solution'}</h3><MathPreview value={previewAr?detail.currentData.DetailedSolutionAr:detail.currentData.DetailedSolutionEn}/>{detail.currentData.YoutubeSolutionUrl&&/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(detail.currentData.YoutubeSolutionUrl)&&<a href={detail.currentData.YoutubeSolutionUrl} target="_blank" rel="noreferrer" className="text-primary underline">{previewAr?'فيديو الحل':'Solution video'}</a>}</div>:<p>{ar?'المعاينة الإدارية غير متاحة':'Admin preview unavailable'}</p>}
    </DialogContent></Dialog>
    <Pagination page={page} pageSize={30} total={bank.currentData?.Total??0} onPageChange={setPage} disabled={bank.isFetching}/>
  </section>;
}
export function EditorialWorkspace({admin,canSubmit,initialStage=0,initialCategory=0,initialTrack=0,create=false,embedded=false,initialTab='published'}:{admin:boolean;canSubmit:boolean;initialStage?:number;initialCategory?:number;initialTrack?:number;create?:boolean;initialTab?:'published'|'requests';embedded?:boolean}){
  const ar=useLocale()==='ar';const [page,setPage]=useState(1);const [selected,setSelected]=useState<number|'new'|null>(create?'new':null);
  const [stage,setStage]=useState(initialStage);const [category,setCategory]=useState(initialCategory);const [track,setTrack]=useState(initialTrack);
  const classification=useGetEditorialClassificationQuery(stage,{skip:admin});
  const list=useGetEditorialDraftsQuery(admin?{page,activeOnly:true,supervisorOnly:true}:page,{skip:admin&&initialTab!=='requests',refetchOnMountOrArgChange:60});
  useEffect(()=>{if(page>1&&list.currentData&&page>Math.max(1,Math.ceil(list.currentData.Total/30)))setPage(Math.max(1,Math.ceil(list.currentData.Total/30)));},[page,list.currentData]);
  const props={admin,canSubmit,reviewOnly:admin&&initialTab==='requests',onSaved:()=>{if(!list.isUninitialized)void list.refetch();},onClose:()=>setSelected(null)};
  const requests=<div className="space-y-3">
    {list.isError&&<button className={btn} onClick={()=>void list.refetch()}>{ar?'إعادة المحاولة':'Retry'}</button>}
    {list.isFetching&&(list.currentData?<MathWorldLoading inline mode="tab"/>:<MathWorldSkeleton kind="table"/>)}
    {list.currentData&&!list.isError&&<div className={atlas.contentTable}><table className="mw-workspace-table min-w-[560px] text-sm">
      <thead><tr><th className="p-3 text-start">ID</th><th className="p-3 text-start">{ar?'المسألة':'Problem'}</th><th className="p-3 text-start">{ar?'الحالة':'Status'}</th><th className="p-3 text-end">{ar?'الإجراء':'Action'}</th></tr></thead><tbody>
      {list.currentData.Items.filter(d=>!admin||!['Published','Withdrawn'].includes(d.Status)).map(d=><tr key={d.Id} className="border-b"><td className="p-3 tabular-nums text-muted-foreground">#{d.SourceProblemId??d.Id}</td><td className="p-3 font-semibold"><ProblemTitle text={(ar?(d.TitleAr||d.QuestionTextAr):(d.TitleEn||d.QuestionTextEn))||(ar?'مسألة محفوظة':'Saved problem')}/></td><td className="p-3"><span className={'rounded-lg px-2 py-1 text-xs font-semibold '+(d.Status==='Published'?'mw-status-active':d.Status==='PendingReview'||d.Status==='Approved'?'bg-yellow-400/15 text-yellow-800 dark:text-yellow-300':'bg-muted text-muted-foreground')}>{labels[d.Status]?.[ar?0:1]??d.Status}</span></td><td className="p-3 text-end"><Tooltip><TooltipTrigger asChild><button type="button" className="mw-admin-action mw-action-view p-2" aria-label={admin?(ar?'مراجعة وتعديل':'Review and edit'):(ar?'عرض':'View')} onClick={()=>setSelected(d.Id)}>{admin?<Edit className="h-4 w-4" aria-hidden="true"/>:<Eye className="h-4 w-4" aria-hidden="true"/>}</button></TooltipTrigger><TooltipContent>{admin?(ar?'مراجعة وتعديل':'Review and edit'):(ar?'عرض':'View')}</TooltipContent></Tooltip></td></tr>)}
      {list.currentData.Items.length===0&&<tr><td colSpan={4} className="p-6 text-center text-muted-foreground">{admin?(ar?'لا توجد مسائل بانتظار المراجعة':'No problems awaiting review'):(ar?'لا توجد مسائل محفوظة':'No saved problems')}</td></tr>}
      </tbody></table></div>}
    {!list.isFetching&&!list.isError&&(list.currentData?.Total??0)>30&&<Pagination page={page} pageSize={30} total={list.currentData?.Total??0} onPageChange={setPage} disabled={list.isFetching}/>}
  </div>;
  return <div data-editorial-studio={admin?"admin":"supervisor"} className={atlas.contentIndex}>{embedded?null:<StaffGridHeader tone="curriculum" title={admin?(initialTab==='requests'?(ar?'مراجعة مسائل المشرفين':'Supervisor problem review'):(ar?'إدارة المسائل':'Problem management')):(ar?'مسائلي':'My problems')} icon={BookOpen} actions={initialTab==='requests'?undefined:<button className={btn+' mw-button-primary text-white'} disabled={selected!==null||(admin&&(!stage||!track||!category))} onClick={()=>setSelected('new')}>{ar?'إضافة مسألة':'Add problem'}</button>}/>}
  <div className="flex justify-end"><EditorialGuide ar={ar}/></div>
  {selected==='new'?<Wizard {...props} initialStage={stage} initialCategory={category} initialTrack={track}/>:typeof selected==='number'?<Existing key={selected} id={selected} {...props}/>:admin?(initialTab==='requests'?requests:<BankReview track={track} stage={stage} category={category} onOpen={id=>setSelected(id)}/>):<><section className="rounded-xl border bg-card p-4 space-y-3"><h2 className="font-bold">{ar?'المحتوى التعليمي':'Learning content'}</h2>{classification.isFetching&&!classification.currentData?<MathWorldLoading compact/>:<div className="grid gap-3 sm:grid-cols-3"><select className={input} aria-label={ar?'المرحلة':'Stage'} value={stage} onChange={e=>{setStage(Number(e.target.value));setTrack(0);setCategory(0);}}><option value={0}>{ar?'اختر المرحلة':'Choose stage'}</option>{classification.data?.Stages.map(x=><option key={x.Id} value={x.Id}>{ar?x.NameAr:x.NameEn}</option>)}</select><select className={input} aria-label={ar?'الصف أو المستوى':'Grade or level'} value={track} disabled={!stage} onChange={e=>{setTrack(Number(e.target.value));setCategory(0);}}><option value={0}>{ar?'اختر الصف أو المستوى':'Choose grade or level'}</option>{classification.currentData?.Tracks.map(x=><option key={x.Id} value={x.Id}>{ar?x.NameAr:x.NameEn}</option>)}</select><select className={input} aria-label={ar?'الفئة':'Category'} value={category} disabled={!track} onChange={e=>setCategory(Number(e.target.value))}><option value={0}>{ar?'اختر الفئة':'Choose category'}</option>{classification.currentData?.Categories.map(x=><option key={x.Id} value={x.Id}>{ar?x.NameAr:x.NameEn}</option>)}</select></div>}<button className={btn+' mw-button-primary text-white'} disabled={!stage||!track||!category} onClick={()=>setSelected('new')}>{ar?'إضافة مسألة':'Add problem'}</button></section><h2 className="font-bold">{ar?'مسائلي':'My problems'}</h2>{requests}</>}
  </div>;
}

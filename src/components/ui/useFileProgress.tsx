'use client';
import {useEffect,useRef,useState} from 'react';
import {useLocale} from 'next-intl';
import {pickLocaleText} from '@/i18n/text';
import {Download,CheckCircle2,AlertCircle} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/Dialog';

type Phase='idle'|'preparing'|'ready'|'error';
type Task=()=>Promise<void>;

/** The API returns one completed file, not byte-level creation progress.
 * Use truthful indeterminate progress; never invent completion percentages. */
export function useFileProgress(){
  const locale=useLocale();
  const [phase,setPhase]=useState<Phase>('idle');
  const pending=useRef(false),mounted=useRef(true);
  const retry=useRef<Task|null>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false;if(timer.current)clearTimeout(timer.current);retry.current=null;};
  },[]);
  async function run(task:Task,preview=false){
    if(pending.current||!mounted.current)return;
    if(timer.current)clearTimeout(timer.current);
    pending.current=true;
    retry.current=()=>run(task,preview);
    setPhase('preparing');
    try{
      await task();
      if(!mounted.current)return;
      retry.current=null;
      setPhase(preview?'idle':'ready');
      if(!preview)timer.current=setTimeout(()=>{if(mounted.current)setPhase('idle');},850);
    }catch{if(mounted.current)setPhase('error');}
    finally{pending.current=false;}
  }
  const modal=<Dialog open={phase!=='idle'} onOpenChange={open=>{if(!open&&phase!=='preparing'){setPhase('idle');retry.current=null;}}}>
    <DialogContent className="max-w-sm text-center" onEscapeKeyDown={event=>{if(phase==='preparing')event.preventDefault();}} onPointerDownOutside={event=>{if(phase==='preparing')event.preventDefault();}}>
      {phase==='ready'?<CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600"/>:phase==='error'?<AlertCircle className="mx-auto h-9 w-9 text-destructive"/>:<Download className="mx-auto h-9 w-9 text-primary"/>}
      <DialogTitle>{phase==='ready'?pickLocaleText(locale,'الملف جاهز','File ready','Bestand klaar'):phase==='error'?pickLocaleText(locale,'تعذّر تجهيز الملف','Could not prepare file','Kan bestand niet voorbereiden'):pickLocaleText(locale,'جارٍ تجهيز الملف…','Preparing your file…','Bestand voorbereiden…')}</DialogTitle>
      <DialogDescription>{phase==='ready'?pickLocaleText(locale,'تم تسليم الملف إلى المتصفح.','The file has been handed to your browser.','Het bestand is aan je browser doorgegeven.'):phase==='error'?pickLocaleText(locale,'يمكنك إعادة المحاولة.','You can retry.','Je kunt het opnieuw proberen.'):pickLocaleText(locale,'جارٍ طلب البيانات وإنشاء الملف.','Requesting data and generating the file.','Gegevens ophalen en bestand genereren.')}</DialogDescription>
      {phase==='preparing'&&<div role="progressbar" aria-label={pickLocaleText(locale,'جارٍ تجهيز الملف','Preparing file','Bestand voorbereiden')} className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full w-full animate-pulse rounded-full bg-gradient-to-r from-[#5c24ff] to-[#ff2399] motion-reduce:animate-none"/></div>}
      {phase==='error'&&<button type="button" className="rounded-xl bg-primary p-3 font-semibold text-primary-foreground" onClick={()=>void retry.current?.()}>{pickLocaleText(locale,'إعادة المحاولة','Retry','Opnieuw proberen')}</button>}
    </DialogContent>
  </Dialog>;
  return {run,modal,busy:phase==='preparing'};
}

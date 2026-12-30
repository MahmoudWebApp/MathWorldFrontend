'use client';
import {useEffect,useRef,useState} from 'react';
import {useLocale} from 'next-intl';
import {Check,Flag,Trophy} from 'lucide-react';
import {pickLocaleText} from '@/i18n/text';
import styles from './JourneyMilestone.module.css';

type Kind='journey'|'challenge'|'exam';
/** A display-only milestone. A revisit is static; only a confirmed transition
 * within the same scope gets motion. No award, score, sound or storage writes. */
export function JourneyMilestone({scope,complete,kind,ar,passed=true}:{scope:string;complete:boolean;kind:Kind;ar:boolean;passed?:boolean}){
  const locale=useLocale();
  const effectiveLocale=locale||(ar?'ar':'en');
  const previous=useRef<{scope:string;complete:boolean}|null>(null);
  const [animated,setAnimated]=useState(false);
  useEffect(()=>{
    const before=previous.current;
    previous.current={scope,complete};
    setAnimated(!!scope&&before?.scope===scope&&!before.complete&&complete&&passed);
  },[scope,complete,passed]);
  if(!scope||!complete)return null;
  const Icon=kind==='exam'&&!passed?Flag:kind==='challenge'?Check:Trophy;
  const label=kind==='exam'&&!passed
    ? pickLocaleText(effectiveLocale,'أتممت التقييم','Assessment completed','Beoordeling voltooid')
    : pickLocaleText(effectiveLocale,'محطة إنجاز','Achievement milestone','Mijlpaal behaald');
  return <div className={styles.milestone} data-journey-milestone={kind} data-passed={passed} data-animate={animated}>
    <div className={styles.art} aria-hidden="true">
      <svg viewBox="0 0 160 112" focusable="false">
        <path d="M8 56H152M80 5V107" stroke="currentColor" opacity=".18" strokeDasharray="3 5"/>
        {[0,1,2].map(i=><polygon key={i} className={styles.ring} points={Array.from({length:6},(_,j)=>{const a=j*Math.PI/3+i*.24;const r=26+i*10;return (80+Math.cos(a)*r)+','+(56+Math.sin(a)*r);}).join(' ')} fill="none" stroke="currentColor" opacity={.5-i*.1} strokeWidth="1.3"/>)}
        {Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;const x=80+Math.cos(a)*49,y=56+Math.sin(a)*49;return <path key={i} className={styles.particle} d={`M${x} ${y-3}l3 3-3 3-3-3Z`} fill="currentColor" opacity=".55"/>;})}
      </svg><div className={styles.emblem}><Icon size={28} strokeWidth={1.7}/></div>
    </div><span className={styles.label}>{label}</span>
  </div>;
}

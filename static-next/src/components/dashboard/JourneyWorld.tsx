'use client';
import {TopicGeometry,topicGeometryKind} from '@/components/math/TopicGeometry';
import {Check,LockKeyhole,Compass} from 'lucide-react';
import styles from './JourneyWorld.module.css';

/** A live mathematical progress dial. The parent owns the existing route and access. */
export function JourneyWorld({categoryId,current,complete,locked,progress}:{categoryId:number;current:boolean;complete:boolean;locked:boolean;progress:number|null}){
 const kind=topicGeometryKind(categoryId)?.[0];
 const value=progress===null?null:Math.max(0,Math.min(100,progress));
 const outline="M60 9 104 34 104 86 60 111 16 86 16 34Z";
 return <div data-world-art data-world-kind={kind??'generic'} data-world-current={current} data-world-complete={complete} data-world-locked={locked} className={styles.world} aria-hidden="true">
   <svg viewBox="0 0 120 120" className={styles.dial} focusable="false">
     <path d={outline} className={styles.base} />
     <path d="M60 19 95 39 95 81 60 101 25 81 25 39Z" className={styles.inner}/>
     {value!==null&&<path data-world-progress={value} d={outline} pathLength="100" strokeDasharray={value+' 100'} className={styles.progress}/>}
     <g className={styles.axis}><path d="M60 0v6M60 114v6M0 60h6M114 60h6"/><circle cx="60" cy="60" r="29"/></g>
   </svg>
   <div className={styles.glyph}>{kind?<TopicGeometry categoryId={categoryId}/>:<Compass/>}</div>
   {(complete||locked||current)&&<div className={styles.status}>{locked?<LockKeyhole size={13}/>:complete?<Check size={15}/>:<span className={styles.currentDot}/>}</div>}
 </div>;
}

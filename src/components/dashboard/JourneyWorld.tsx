'use client';
import {TopicGeometry,topicGeometryKind} from '@/components/math/TopicGeometry';
import {Check,LockKeyhole,Compass} from 'lucide-react';
import type {CSSProperties} from 'react';
import styles from './JourneyWorld.module.css';

/** Existing stable curriculum geometry; no new content classifications or images. */
const landscapes:Record<string,{hue:string;shape:'peak'|'steps'|'orbit'|'blocks'}>={
  arithmetic:{hue:'#ff80bc',shape:'blocks'},algebra:{hue:'#b49aff',shape:'orbit'},
  geometry:{hue:'#a893ff',shape:'peak'},probability:{hue:'#ff80bc',shape:'blocks'},
  numberTheory:{hue:'#85d9e7',shape:'steps'},ratio:{hue:'#85d9e7',shape:'steps'},
  trigonometry:{hue:'#b49aff',shape:'orbit'},calculus:{hue:'#85d9e7',shape:'orbit'},
  matrix:{hue:'#ff80bc',shape:'blocks'},statistics:{hue:'#85d9e7',shape:'steps'},
  sequence:{hue:'#ff80bc',shape:'steps'},discrete:{hue:'#a893ff',shape:'peak'},
  placeValue:{hue:'#85d9e7',shape:'blocks'},measurement:{hue:'#85d9e7',shape:'steps'},
  inequality:{hue:'#ff80bc',shape:'peak'},exponential:{hue:'#b49aff',shape:'orbit'},
  vector:{hue:'#85d9e7',shape:'peak'},analytic:{hue:'#b49aff',shape:'orbit'},
  numerical:{hue:'#85d9e7',shape:'steps'},optimization:{hue:'#ff80bc',shape:'peak'},
};
export function JourneyWorld({categoryId,current,complete,locked,progress}:{categoryId:number;current:boolean;complete:boolean;locked:boolean;progress:number|null}){
  const kind=topicGeometryKind(categoryId)?.[0];
  const world=kind?landscapes[kind]:undefined;
  const shape=world?.shape??'orbit';
  return <div data-world-art data-world-kind={kind??'generic'} data-world-current={current} data-world-complete={complete} data-world-locked={locked} className={styles.world} style={{'--world-hue':world?.hue??'#b49aff'} as CSSProperties} aria-hidden="true">
    <svg viewBox="0 0 240 180" className={styles.landscape} focusable="false">
      <g className={styles.construction} fill="none" stroke="currentColor">
        <ellipse cx="120" cy="106" rx="105" ry="43" strokeDasharray="2 7"/>
        <ellipse cx="120" cy="106" rx="88" ry="34" strokeDasharray="7 7"/>
        <path d="M12 106H228M120 12V168M30 50l180 112M30 162L210 50" opacity=".35"/>
      </g>
      <g className={styles.island} stroke="currentColor" strokeLinejoin="round">
        <path d="M25 111 120 149 215 111 215 123 120 167 25 123Z" fill="#141027" strokeOpacity=".6"/>
        <path d="M25 111 120 73 215 111 120 149Z" fill="#302251" strokeOpacity=".9"/>
        <path d="M120 149V167M48 120v11M72 130v11M168 130v11M192 120v11" opacity=".45"/>
        <path d="M48 111 120 82 192 111 120 140Z" fill="none" strokeDasharray="3 5" opacity=".6"/>
      </g>
      <g className={styles.sculpture} stroke="currentColor" strokeLinejoin="round" fill="none" strokeWidth="1.5">
        {shape==='peak'?<><path d="M52 108 89 32 126 108 89 124Z" fill="#34265c"/><path d="M89 32 151 105 126 108M89 32V124" opacity=".8"/><path d="M145 110 174 53 198 110 174 121Z" fill="#39235b"/><path d="M174 53V121"/></>:shape==='steps'?<><path d="M45 115V94l29-12 29 12v21l-29 12Z" fill="#272c52"/><path d="M74 127V106l29-12M45 94l29 12"/><path d="M91 102V70l29-12 29 12v32l-29 12Z" fill="#30265a"/><path d="M120 114V82l29-12M91 70l29 12"/><path d="M137 91V44l29-12 29 12v47l-29 12Z" fill="#30265a"/><path d="M166 103V56l29-12M137 44l29 12"/></>:shape==='blocks'?<><path d="M49 103V59l40-16 40 16v44l-40 16Z" fill="#34265c"/><path d="M89 119V75l40-16M49 59l40 16M89 97l40-16M69 67v44"/><path d="M141 107V78l25-10 25 10v29l-25 10Z" fill="#39235b"/><path d="M166 117V88l25-10M141 78l25 10"/></>:<><ellipse cx="120" cy="76" rx="74" ry="31" transform="rotate(-27 120 76)"/><ellipse cx="120" cy="76" rx="64" ry="24" transform="rotate(32 120 76)" opacity=".8"/><path d="M120 27 162 51 162 101 120 125 78 101 78 51Z" fill="#34265c"/><path d="M78 51 120 76 162 51M120 76V125M120 27V76" opacity=".8"/></>}
      </g>
      {current&&<g className={styles.portal} fill="none" stroke="currentColor"><ellipse cx="120" cy="78" rx="92" ry="61" strokeWidth="2"/><ellipse cx="120" cy="78" rx="98" ry="66" strokeDasharray="1 9"/><path d="M120 5v10M120 141v9M15 78h10M215 78h10" strokeWidth="2"/></g>}
      {progress!==null&&<path d="M35 145 120 180 205 145" fill="none" stroke="currentColor" strokeWidth="2" opacity=".15"/>}
      {progress!==null&&<path d="M35 145 120 180 205 145" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={progress+' 100'} pathLength="100"/>}
    </svg>
    <div className={styles.glyph}>{kind?<TopicGeometry categoryId={categoryId}/>:<Compass/>}</div>
    {(complete||locked)&&<div className={styles.status} data-locked={locked}>{locked?<LockKeyhole size={17}/>:<Check size={19}/>}</div>}
  </div>;
}

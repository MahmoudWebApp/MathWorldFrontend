"use client";

import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Check, Crown, Volume2, VolumeX } from 'lucide-react';
import { pickLocaleText } from '@/i18n/text';

type CelebrationKind = 'answer' | 'premium';
const soundKey = 'mathsuper-celebration-sound';
export const ANSWER_CELEBRATION_MS = 1400;
export const PREMIUM_CELEBRATION_MS = 3200;

/** Local, opt-in audio. Prepare within the trusted submit gesture, play only
 * after the caller has confirmed success; silence is always a safe fallback. */
export function useCelebrationSound() {
  const [enabled, setEnabled] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function close() {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    const context = audio.current;
    audio.current = null;
    if (context && context.state !== 'closed') void context.close().catch(()=>{});
  }
  useEffect(()=>{
    try { setEnabled(localStorage.getItem(soundKey) === 'on'); } catch {}
    return close;
  },[]);
  function toggle() {
    const next = !enabled;
    setEnabled(next);
    try { localStorage.setItem(soundKey,next?'on':'off'); } catch {}
    if (!next) close();
  }
  function prepare() {
    close();
    if (!enabled) return;
    try {
      const Context = window.AudioContext || (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!Context) return;
      const context = new Context();
      audio.current = context;
      void context.resume().catch(()=>{});
    } catch { close(); }
  }
  function finish(kind: CelebrationKind | null) {
    const context = audio.current;
    if (!kind || !enabled || !context || context.state !== 'running') { close(); return; }
    try {
      // Original short, soft synthesized motifs; no external asset or autoplay.
      const notes = kind === 'answer' ? [523.25,659.25,783.99,1046.5] : [261.63,392,523.25,659.25,783.99,1046.5];
      const step = kind === 'answer' ? .085 : .13;
      const decay = kind === 'answer' ? .25 : .62;
      const start = context.currentTime + .015;
      notes.forEach((frequency,index)=>{
        const oscillator=context.createOscillator(), gain=context.createGain();
        const t=start+index*step;
        oscillator.type='sine'; oscillator.frequency.value=frequency;
        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(.045,t+.015);
        gain.gain.exponentialRampToValueAtTime(.0001,t+decay);
        oscillator.connect(gain);gain.connect(context.destination);
        oscillator.start(t);oscillator.stop(t+decay);
      });
      closeTimer.current=setTimeout(close,Math.ceil((step*(notes.length-1)+decay)*1000)+120);
    } catch { close(); }
  }
  return {enabled,toggle,prepare,finish};
}

export function CelebrationSoundToggle({ar,enabled,onToggle,disabled=false}:{ar:boolean;enabled:boolean;onToggle:()=>void;disabled?:boolean}) {
  const locale=useLocale();
  const effectiveLocale=locale||(ar?'ar':'en');
  const Icon=enabled?Volume2:VolumeX;
  return <button type="button" data-celebration-sound aria-pressed={enabled} disabled={disabled}
    onClick={onToggle} className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-border px-3 text-xs font-bold text-muted-foreground hover:text-primary focus-visible:outline-2 disabled:opacity-50">
    <Icon className="h-4 w-4" aria-hidden="true"/>{pickLocaleText(effectiveLocale,'صوت الاحتفال','Celebration sound','Succesgeluid')}
  </button>;
}

/** Mathematical construction lines and a single finite seal reveal. */
export function CelebrationSeal({kind,ar}:{kind:CelebrationKind;ar:boolean}) {
  const locale=useLocale();
  const effectiveLocale=locale||(ar?'ar':'en');
  const premium=kind==='premium';
  const Icon=premium?Crown:Check;
  return <div data-celebration-seal={kind} aria-hidden="true" className={'mw-celebration-seal '+(premium?'mw-celebration-premium':'mw-celebration-answer')}>
    <svg viewBox="0 0 280 150" fill="none" className="mw-celebration-geometry" focusable="false">
      <path d="M12 75H268M140 5V145" stroke="currentColor" opacity=".14" strokeDasharray="3 5"/>
      {[0,1,2].map(i=><polygon key={i} className="mw-celebration-ring" points={Array.from({length:6},(_,j)=>{const a=j*Math.PI/3+i*.26;const r=30+i*18;return (140+Math.cos(a)*r)+','+(75+Math.sin(a)*r);}).join(' ')} stroke={premium?['#EAB308','#FFE5A3','#B98535'][i]:['#5C24FF','#FF2399','#F5C518'][i]} strokeWidth="1.4" opacity=".55" style={{animationDelay:i*65+'ms'}}/>)}
      <path className="mw-celebration-trace" d="M140 18L189 46V104L140 132L91 104V46Z" stroke="currentColor" strokeWidth="1.5" pathLength="1"/>
      {Array.from({length:28},(_,i)=>{const a=i*2.399963;const r=40+(i%6)*5;const x=140+Math.cos(a)*r,y=75+Math.sin(a)*r;const sides=3+i%4;return <polygon key={i} className="mw-celebration-particle" points={Array.from({length:sides},(_,j)=>{const angle=a+j*2*Math.PI/sides;return (x+Math.cos(angle)*(2+i%3))+','+(y+Math.sin(angle)*(2+i%3));}).join(' ')} stroke={(premium?['#EAB308','#FFE5A3','#B98535']:['#5C24FF','#FF2399','#F5C518'])[i%3]} strokeWidth="1.4" style={{animationDelay:(i%4)*35+'ms'}}/>;})}
    </svg>
    <div className="mw-celebration-emblem"><Icon strokeWidth={1.7} className="h-10 w-10"/></div>
    <span className="mw-celebration-index" dir={ar?'rtl':'ltr'}>{premium?'MATHSUPER / PREMIUM':pickLocaleText(effectiveLocale,'إنجاز / 01','ACHIEVEMENT / 01','PRESTATIE / 01')}</span>
  </div>;
}

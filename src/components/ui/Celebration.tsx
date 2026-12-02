"use client";

import { useEffect, useRef, useState } from 'react';
import { Check, Crown, Volume2, VolumeX } from 'lucide-react';

type CelebrationKind = 'answer' | 'premium';
const soundKey = 'mathsuper-celebration-sound';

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
      const notes = kind === 'answer' ? [523.25,659.25,783.99] : [392,523.25,659.25,783.99,1046.50];
      const step = kind === 'answer' ? .085 : .105;
      const start = context.currentTime + .015;
      notes.forEach((frequency,index)=>{
        const oscillator=context.createOscillator(), gain=context.createGain();
        const t=start+index*step;
        oscillator.type='sine'; oscillator.frequency.value=frequency;
        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(kind==='answer'?.045:.035,t+.018);
        gain.gain.exponentialRampToValueAtTime(.0001,t+.22);
        oscillator.connect(gain);gain.connect(context.destination);
        oscillator.start(t);oscillator.stop(t+.24);
      });
      closeTimer.current=setTimeout(close,kind==='answer'?550:850);
    } catch { close(); }
  }
  return {enabled,toggle,prepare,finish};
}

export function CelebrationSoundToggle({ar,enabled,onToggle,disabled=false}:{ar:boolean;enabled:boolean;onToggle:()=>void;disabled?:boolean}) {
  const Icon=enabled?Volume2:VolumeX;
  return <button type="button" data-celebration-sound aria-pressed={enabled} disabled={disabled}
    onClick={onToggle} className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-border px-3 text-xs font-bold text-muted-foreground hover:text-primary focus-visible:outline-2 disabled:opacity-50">
    <Icon className="h-4 w-4" aria-hidden="true"/>{ar?'صوت الاحتفال':'Celebration sound'}
  </button>;
}

/** Mathematical construction lines and a single finite seal reveal. */
export function CelebrationSeal({kind,ar}:{kind:CelebrationKind;ar:boolean}) {
  const premium=kind==='premium';
  const Icon=premium?Crown:Check;
  return <div data-celebration-seal={kind} aria-hidden="true" className={'mw-celebration-seal '+(premium?'mw-celebration-premium':'mw-celebration-answer')}>
    <svg viewBox="0 0 280 150" fill="none" className="mw-celebration-geometry" focusable="false">
      <path d="M12 75H268M140 5V145M48 18L232 132M48 132L232 18" stroke="currentColor" opacity=".14" strokeDasharray="3 5"/>
      <ellipse cx="140" cy="75" rx="120" ry="43" transform="rotate(-18 140 75)" stroke="currentColor" opacity=".35"/>
      <ellipse cx="140" cy="75" rx="120" ry="43" transform="rotate(18 140 75)" stroke="currentColor" opacity=".35"/>
      <circle cx="140" cy="75" r="63" stroke="currentColor" opacity=".25" strokeDasharray="2 6"/>
      <path className="mw-celebration-trace" d="M140 18L189 46V104L140 132L91 104V46Z" stroke="currentColor" strokeWidth="1.5" pathLength="1"/>
      {[0,1,2,3,4,5].map(i=>{const angle=i*Math.PI/3;return <circle key={i} cx={140+Math.cos(angle)*63} cy={75+Math.sin(angle)*63} r="2.5" fill="currentColor"/>;})}
    </svg>
    <div className="mw-celebration-emblem"><Icon strokeWidth={1.7} className="h-10 w-10"/></div>
    <span className="mw-celebration-index" dir={ar?'rtl':'ltr'}>{premium?'MATHSUPER / PREMIUM':ar?'إنجاز / 01':'ACHIEVEMENT / 01'}</span>
  </div>;
}

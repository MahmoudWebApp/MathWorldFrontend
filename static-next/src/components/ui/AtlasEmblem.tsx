import type { ReactNode } from 'react';

/** A shared mathematical medal frame; semantic state remains owned by callers. */
export function AtlasEmblem({children,earned=false,locked=false,className=''}:{children:ReactNode;earned?:boolean;locked?:boolean;className?:string}){
  return <span className={'relative inline-grid shrink-0 place-items-center '+className} aria-hidden="true"
    style={{color:locked?'var(--color-muted-foreground)':'var(--color-reward-gold)'}}>
    <svg viewBox="0 0 64 64" className="pointer-events-none absolute inset-0 h-full w-full" fill="none">
      <path d="M32 3 57 17 57 47 32 61 7 47 7 17Z" fill="currentColor" fillOpacity={earned && !locked ? .16 : .055} stroke="currentColor" strokeOpacity={earned && !locked ? .9 : .46} strokeWidth="1.4"/>
      <path d="M32 9 51.9 20.5 51.9 43.5 32 55 12.1 43.5 12.1 20.5Z" stroke="currentColor" strokeOpacity=".28" strokeDasharray="3 4"/>
      <path d="M32 3V9M57 17 52 20M57 47 52 44M32 61V55M7 47 12 44M7 17 12 20" stroke="currentColor" strokeOpacity=".65"/>
      {earned&&!locked&&<g fill="currentColor"><circle cx="32" cy="3" r="1.8"/><circle cx="57" cy="17" r="1.8"/><circle cx="7" cy="47" r="1.8"/></g>}
    </svg>
    <span className="relative grid place-items-center">{children}</span>
  </span>;
}

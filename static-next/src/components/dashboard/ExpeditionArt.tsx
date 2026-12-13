import type {CSSProperties} from 'react';

/** Deterministic vector scenery. The scene depicts navigation, not a reward or score. */
export function ExpeditionBackdrop({count,exam=false}:{count:number;exam?:boolean}){
  const n=Math.max(1,count);
  const pts=Array.from({length:n},(_,i)=>({x:(i+.5)*1000/n,y:exam?145-i*46:90+(i%2===0?18:-18)}));
  const route=pts.map((p,i)=>i===0?`M${p.x} ${p.y}`:`C${(pts[i-1].x+p.x)/2} ${pts[i-1].y} ${(pts[i-1].x+p.x)/2} ${p.y} ${p.x} ${p.y}`).join(' ');
  return <svg viewBox="0 0 1000 220" preserveAspectRatio="none" data-expedition-art aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" opacity=".22">
      <path d="M0 190L220 62 420 184 640 30 840 158 1000 68M0 220L260 100 450 220M560 220L790 110 1000 202" strokeWidth="1.5"/>
      <path d="M0 195H1000M0 40H1000" strokeDasharray="3 9"/>
      {[0,1,2,3].map(i=><ellipse key={i} cx={100+i*270} cy={180-i%2*70} rx="92" ry="25" transform={`rotate(-12 ${100+i*270} ${180-i%2*70})`}/>)}
    </g>
    <path d={route} fill="none" stroke="currentColor" opacity=".15" strokeWidth="12"/>
    <path d={route} fill="none" stroke="currentColor" strokeDasharray="4 10" strokeLinecap="round" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
  </svg>;
}
export function ExpeditionGate({index,exam=false}:{index:number;exam?:boolean}){
  return <svg viewBox="0 0 100 106" data-expedition-gate aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M5 81 50 61 95 81 50 103Z" fill="#24152e" strokeOpacity=".7"/>
      <path d="M5 81v7l45 17 45-17v-7M50 103v2" strokeOpacity=".5"/>
      {exam?(index===0?<><path d="M20 75V42l30-16 30 16v33L50 90Z" fill="#33214e"/><path d="M20 42 50 57 80 42M50 57v33"/></>:index===1?<><path d="M17 77 17 59 37 50 37 34 57 25 57 10 82 22V72L50 90Z" fill="#3c245c"/><path d="M17 59l33 16 32-16M37 34l45 20M57 25l25 13"/></>:<><path d="M13 78 50 8 87 78 50 94Z" fill="#49306b"/><path d="M50 8V94M13 78l37-16 37 16"/><circle cx="50" cy="8" r="5" fill="currentColor"/></>):<><ellipse data-portal-halo cx="50" cy="43" rx="42" ry="41" strokeOpacity=".32" strokeDasharray="2 5"/><path data-portal-body d="M50 7 82 25 82 65 50 84 18 65 18 25Z" fill="#431d35"/><path data-portal-inner d="M50 16 74 30 74 60 50 75 26 60 26 30Z" strokeOpacity=".7"/><path d="M50 2v12M50 76v12M8 45h12M80 45h12" strokeOpacity=".55"/></>}
    </g>
  </svg>;
}
export function expeditionPosition(index:number,exam=false):CSSProperties{
 return {'--expedition-rise':(exam?index*24:(index%2===0?0:20))+'px'} as CSSProperties;
}

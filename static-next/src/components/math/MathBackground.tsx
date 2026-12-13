'use client';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

// Mathematical Atlas: a deterministic coordinate field, not invented student data.
// All paths are computed from functions; SSR and client receive identical geometry.
const width=1440;
const wave=(x:number)=>450-105*Math.sin((x-40)*Math.PI/340);
const parabola=(x:number)=>170+0.00054*(x-760)**2;
const sample=(fn:(x:number)=>number)=>Array.from({length:121},(_,i)=>{
  const x=i*width/120;
  return (i===0?'M':'L')+x.toFixed(2)+' '+fn(x).toFixed(2);
}).join(' ');
const nodes=[120,300,480,660,840,1020,1200,1380];
const markerSamples=Array.from({length:61},(_,i)=>300+i*12);
const steps=Array.from({length:9},(_,i)=>i*180);

export function MathBackground(){
  const reduced=useReducedMotion();
  const [mounted,setMounted]=useState(false);
  useEffect(()=>setMounted(true),[]);
  // Keep the server and first client render identical, even with reduced motion.
  const animate=mounted&&reduced===false;
  return <div className="math-global-background" aria-hidden="true" data-atlas-motion={animate?"enabled":"static"}>
    <div className="math-global-grid"/>
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full" fill="none" focusable="false">
      <g stroke="#5c24ff" opacity=".075" strokeWidth="1">
        <path d="M0 450H1440M720 0V900"/>
        {steps.map(x=><path key={x} d={`M${x} 445V455`}/>)}
        <circle cx="720" cy="450" r="164" strokeDasharray="4 8"/>
        <circle cx="720" cy="450" r="245" strokeDasharray="2 12"/>
      </g>
      <g strokeWidth="1.6" strokeLinecap="round">
        <motion.path d={sample(wave)} stroke="#5c24ff" opacity=".14"
          initial={false} animate={animate?{pathLength:[0,1]}:{pathLength:1}}
          transition={{duration:1.15,ease:'easeOut'}}/>
        <motion.path d={sample(parabola)} stroke="#ff2399" opacity=".11"
          initial={false} animate={animate?{pathLength:[0,1]}:{pathLength:1}}
          transition={{duration:1.35,ease:'easeOut'}}/>
      </g>
      <g fill="#5c24ff" opacity=".16">
        {nodes.map(x=><circle key={x} cx={x} cy={wave(x)} r="3"/>)}
      </g>
      <g fill="#ff2399" opacity=".12">
        <circle cx="760" cy="170" r="4"/>
        <path d="M748 170H772M760 158V182" stroke="#ff2399"/>
      </g>
      <motion.circle r="5" fill="#ff2399" opacity=".25" initial={false}
        animate={animate?{cx:markerSamples,cy:markerSamples.map(wave)}:{cx:1020,cy:wave(1020)}}
        transition={{duration:1.35,ease:'easeOut'}}/>
      <g fill="#5c24ff" opacity=".12" fontFamily="monospace" fontSize="14">
        <text x="96" y="418">y = sin(x)</text>
        <text x="805" y="155">y = ax² + c</text>
        <text x="731" y="444">0</text>
      </g>
    </svg>
  </div>;
}

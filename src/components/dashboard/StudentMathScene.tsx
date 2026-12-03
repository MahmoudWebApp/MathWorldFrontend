'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import styles from './StudentMathScene.module.css';

type Scene='journey'|'challenge'|'exam';
type Point=[number,number,number];
type Edge=[Point,Point];
const ring=(r:number,z=0):Point[]=>Array.from({length:6},(_,i)=>[r*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3),z]);
function polygon(points:Point[]):Edge[]{return points.map((p,i)=>[p,points[(i+1)%points.length]]);}
function geometry(scene:Scene):Edge[]{
  if(scene==='journey'){
    const a=ring(.57,-.40),b=ring(.57,.40);
    return [...polygon(a),...polygon(b),...a.map((p,i):Edge=>[p,b[i]])];
  }
  if(scene==='challenge'){
    const points=ring(.73);
    const top:Point=[0,0,.64],bottom:Point=[0,0,-.64];
    return [...polygon(points),...points.flatMap((p):Edge[]=>[[p,top],[p,bottom]])];
  }
  const result:Edge[]=[];
  for(let i=0;i<3;i++){
    const x=-.61+i*.44,y=-.64+i*.40;
    const a:Point[]=[[x,y,-.27],[x+.38,y,-.27],[x+.38,y+.32,-.27],[x,y+.32,-.27]];
    const b:Point[]=a.map(([px,py])=>[px,py,.27]);
    result.push(...polygon(a),...polygon(b),...a.map((p,j):Edge=>[p,b[j]]));
  }
  return result;
}


function faces(scene:Scene):Point[]{
  const fan=(p:Point[])=>p.slice(1,-1).flatMap((v,i)=>[p[0],v,p[i+2]]);
  const prism=(a:Point[],b:Point[])=>[
    ...fan(a),...fan(b),...a.flatMap((p,i)=>fan([p,a[(i+1)%a.length],b[(i+1)%a.length],b[i]]))
  ];
  if(scene==='journey')return prism(ring(.57,-.40),ring(.57,.40));
  if(scene==='challenge'){
    const r=ring(.73),top:Point=[0,0,.64],bottom:Point=[0,0,-.64];
    return r.flatMap((p,i)=>[p,r[(i+1)%r.length],top,p,r[(i+1)%r.length],bottom]);
  }
  const result:Point[]=[];
  for(let i=0;i<3;i++){
    const x=-.61+i*.44,y=-.64+i*.40;
    const a:Point[]=[[x,y,-.27],[x+.38,y,-.27],[x+.38,y+.32,-.27],[x,y+.32,-.27]];
    result.push(...prism(a,a.map(([px,py])=>[px,py,.27])));
  }
  return result;
}

/** One short GPU-rendered mathematical construction, with the original SVG as fallback.
 * No animation loop after arrival, no network/dependency or interaction interception.
 * Ring represents verified progress only, never an invented score.
 */
export function StudentMathScene({scene,progress,fallback}:{scene:Scene;progress?:number|null;fallback:ReactNode}){
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const fallbackRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const target=canvasRef.current,fallbackNode=fallbackRef.current;
    if(!target||!fallbackNode||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const canvas=target,placeholder=fallbackNode,parent=canvas.parentElement;
    if(!parent)return;
    const root=parent;
    let gl:WebGLRenderingContext|null=null;
    try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});}catch{return;}
    if(!gl)return;
    const ctx=gl;
    let frame=0,disposed=false,observer:IntersectionObserver|undefined;
    let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null;
    const shaders:WebGLShader[]=[];
    const showFallback=()=>{canvas.style.visibility='hidden';placeholder.style.visibility='visible';root.dataset.renderer='svg';root.dataset.motion='idle';};
    const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;};
    const onLost=()=>{stop();showFallback();};
    const onMove=(e:PointerEvent)=>{if(e.pointerType==='touch'||frame||ctx.isContextLost())return;const r=canvas.getBoundingClientRect();if(r.width&&r.height)render(1,Math.max(-.5,Math.min(.5,(e.clientX-r.left)/r.width-.5)),Math.max(-.25,Math.min(.25,((e.clientY-r.top)/r.height-.5)*.5)));};
    const onLeave=()=>{if(!frame&&!ctx.isContextLost())render(1);};
    canvas.addEventListener('webglcontextlost',onLost);
    const cleanup=()=>{disposed=true;stop();observer?.disconnect();canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('pointerleave',onLeave);if(buffer)ctx.deleteBuffer(buffer);if(program)ctx.deleteProgram(program);shaders.forEach(s=>ctx.deleteShader(s));showFallback();};
    function shader(type:number,code:string){
      const s=ctx.createShader(type);if(!s)return null;
      shaders.push(s);ctx.shaderSource(s,code);ctx.compileShader(s);
      return ctx.getShaderParameter(s,ctx.COMPILE_STATUS)?s:null;
    }
    const v=shader(ctx.VERTEX_SHADER,'attribute vec3 pos; uniform float angle; uniform float tilt; void main(){float c=cos(angle),s=sin(angle); vec3 p=vec3(c*pos.x+s*pos.z,pos.y,-s*pos.x+c*pos.z); float t=cos(tilt),u=sin(tilt); p=vec3(p.x,t*p.y-u*p.z,u*p.y+t*p.z); gl_Position=vec4(p.xy*.82/(1.0+p.z*.22),0.,1.); gl_PointSize=2.0;}');
    const f=shader(ctx.FRAGMENT_SHADER,'precision mediump float; uniform vec4 tint; void main(){gl_FragColor=tint;}');
    if(!v||!f){cleanup();return;}
    program=ctx.createProgram();buffer=ctx.createBuffer();
    if(!program||!buffer){cleanup();return;}
    ctx.attachShader(program,v);ctx.attachShader(program,f);ctx.linkProgram(program);
    if(!ctx.getProgramParameter(program,ctx.LINK_STATUS)){cleanup();return;}
    ctx.useProgram(program);ctx.bindBuffer(ctx.ARRAY_BUFFER,buffer);
    const pos=ctx.getAttribLocation(program,'pos'),angle=ctx.getUniformLocation(program,'angle'),tilt=ctx.getUniformLocation(program,'tilt'),tint=ctx.getUniformLocation(program,'tint');
    if(pos<0||!angle||!tilt||!tint){cleanup();return;}
    ctx.enableVertexAttribArray(pos);ctx.vertexAttribPointer(pos,3,ctx.FLOAT,false,0,0);
    const edges=geometry(scene);
    const mesh=new Float32Array(edges.flatMap(([a,b])=>[...a,...b]));
    const surface=new Float32Array(faces(scene).flat());
    const valid=typeof progress==='number'&&Number.isFinite(progress);
    const value=typeof progress==='number'&&valid?Math.max(0,Math.min(1,progress/100)):0;
    const arc=(fraction:number)=>new Float32Array(Array.from({length:Math.floor(64*fraction)+1},(_,i)=>{
      const t=Math.PI/2-i/64*Math.PI*2;
      return [1.02*Math.cos(t),1.02*Math.sin(t),0];
    }).flat());
    const outline=arc(1),filled=arc(value);
    const rgb=scene==='challenge'?[1,.73,.73]:scene==='journey'?[1,.48,.79]:[.81,.68,1];
    function draw(data:Float32Array,mode:number,color:number[],a:number,b:number){
      ctx.bufferData(ctx.ARRAY_BUFFER,data,ctx.DYNAMIC_DRAW);
      ctx.uniform1f(angle,a);ctx.uniform1f(tilt,b);
      ctx.uniform4f(tint,color[0],color[1],color[2],color[3]);
      ctx.drawArrays(mode,0,data.length/3);
    }
    function render(t:number,yaw=0,pitch=0){
      if(disposed||ctx.isContextLost())return;
      ctx.viewport(0,0,canvas.width,canvas.height);
      ctx.clearColor(0,0,0,0);ctx.clear(ctx.COLOR_BUFFER_BIT);
      ctx.enable(ctx.BLEND);ctx.blendFunc(ctx.SRC_ALPHA,ctx.ONE_MINUS_SRC_ALPHA);
      draw(outline,ctx.LINE_STRIP,[1,1,1,.23],0,0);
      if(valid&&value>0)draw(filled,ctx.LINE_STRIP,[...rgb,1],0,0);
      const a=.53+(1-t)*.9+yaw,b=.35+pitch;
      draw(surface,ctx.TRIANGLES,[...rgb,.15],a,b);
      draw(mesh,ctx.LINES,[...rgb,.95],a,b);
      draw(mesh,ctx.POINTS,[1,1,1,.85],a,b);
      canvas.style.visibility='visible';placeholder.style.visibility='hidden';root.dataset.renderer='webgl';root.dataset.motion=t<1?'arriving':'idle';
    }
    function start(){
      if(disposed||frame)return;
      const startAt=performance.now();
      const tick=(now:number)=>{frame=0;const t=Math.min(1,(now-startAt)/700);render(1-Math.pow(1-t,3));if(t<1&&!disposed&&!ctx.isContextLost())frame=requestAnimationFrame(tick);};
      frame=requestAnimationFrame(tick);
    }
    canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerleave',onLeave);
    if(typeof IntersectionObserver!=='undefined'){
      observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();start();}});
      observer.observe(canvas);
    }else start();
    return cleanup;
  },[scene,progress]);
  return <div data-student-math-scene={scene} data-renderer="svg" data-motion="idle" aria-hidden="true" style={{position:'relative',width:'100%',aspectRatio:'1',maxHeight:104}}>
    <div ref={fallbackRef} className={styles.fallback} style={{position:'absolute',inset:0,display:'grid',placeItems:'center'}}>{fallback}</div>
    <canvas ref={canvasRef} width={208} height={208} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',visibility:'hidden',touchAction:'pan-y'}}/>
  </div>;
}

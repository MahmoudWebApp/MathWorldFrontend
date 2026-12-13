'use client';
import {useEffect,useRef} from 'react';

/** One GPU overlay for the entire real route. The SVG trail and links always remain usable. */
export function JourneyMapLight({revision}:{revision:string}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current,host=canvas?.parentElement;
    if(!canvas||!host||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    let gl:WebGLRenderingContext|null=null;
    try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});}catch{return;}
    if(!gl)return;
    const ctx=gl,c=canvas,root=host;
    let disposed=false,frame=0;
    const vs=ctx.createShader(ctx.VERTEX_SHADER),fs=ctx.createShader(ctx.FRAGMENT_SHADER),program=ctx.createProgram(),buffer=ctx.createBuffer();
    const release=()=>{if(vs)ctx.deleteShader(vs);if(fs)ctx.deleteShader(fs);if(program)ctx.deleteProgram(program);if(buffer)ctx.deleteBuffer(buffer);};
    if(!vs||!fs||!program||!buffer){release();return;}
    ctx.shaderSource(vs,'attribute vec2 point;attribute vec4 shade;varying vec4 color;void main(){gl_Position=vec4(point,0.,1.);color=shade;}');
    ctx.shaderSource(fs,'precision mediump float;varying vec4 color;void main(){gl_FragColor=vec4(color.rgb*color.a,color.a);}');
    ctx.compileShader(vs);ctx.compileShader(fs);
    if(!ctx.getShaderParameter(vs,ctx.COMPILE_STATUS)||!ctx.getShaderParameter(fs,ctx.COMPILE_STATUS)){release();return;}
    ctx.attachShader(program,vs);ctx.attachShader(program,fs);ctx.linkProgram(program);
    if(!ctx.getProgramParameter(program,ctx.LINK_STATUS)){release();return;}
    const pos=ctx.getAttribLocation(program,'point'),shade=ctx.getAttribLocation(program,'shade');
    if(pos<0||shade<0){release();return;}
    const hide=()=>{c.style.visibility='hidden';root.dataset.mapRenderer='svg';};
    const paint=()=>{
      frame=0;if(disposed||ctx.isContextLost())return;
      const rect=root.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      const max=Math.min(4096,ctx.getParameter(ctx.MAX_RENDERBUFFER_SIZE) as number);
      const scale=Math.min(window.devicePixelRatio||1,max/rect.width,max/rect.height,1.5);
      c.width=Math.max(1,Math.round(rect.width*scale));c.height=Math.max(1,Math.round(rect.height*scale));
      const vertices:number[]=[];
      const vertex=(x:number,y:number,r:number,g:number,b:number,a:number)=>vertices.push(x/rect.width*2-1,1-y/rect.height*2,r,g,b,a);
      // Actual completed segments only; unfinished segments retain their dashed SVG route.
      root.querySelectorAll<SVGPathElement>('svg[data-map-rail] path[data-traversed="true"]').forEach(path=>{
        const matrix=path.getScreenCTM();if(!matrix)return;
        const length=path.getTotalLength();
        const steps=Math.max(2,Math.ceil(length/2));
        const point=(i:number)=>{const p=path.getPointAtLength(length*i/steps);const v=new DOMPoint(p.x,p.y).matrixTransform(matrix);return [v.x-rect.left,v.y-rect.top];};
        for(let i=0;i<steps;i++){
          const a=point(i),b=point(i+1),dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
          const nx=-dy/d,ny=dx/d;
          for(const [w,alpha] of [[9,.12],[4,.26]]){
            const A=[a[0]+nx*w,a[1]+ny*w],B=[b[0]+nx*w,b[1]+ny*w],C=[a[0]-nx*w,a[1]-ny*w],D=[b[0]-nx*w,b[1]-ny*w];
            for(const v of [A,B,C,C,B,D])vertex(v[0],v[1],.2,.86,.55,alpha);
          }
        }
      });
      const current=root.querySelector('[data-current="true"] [data-world-art]')?.getBoundingClientRect();
      if(current){
        const x=current.left+current.width/2-rect.left,y=current.top+current.height/2-rect.top,r=Math.max(current.width,current.height)*.73;
        for(let i=0;i<48;i++){
          const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
          vertex(x,y,1,.20,.60,.28);
          vertex(x+Math.cos(a)*r,y+Math.sin(a)*r,1,.20,.60,0);
          vertex(x+Math.cos(b)*r,y+Math.sin(b)*r,1,.20,.60,0);
        }
      }
      ctx.viewport(0,0,c.width,c.height);ctx.clearColor(0,0,0,0);ctx.clear(ctx.COLOR_BUFFER_BIT);
      ctx.useProgram(program);ctx.bindBuffer(ctx.ARRAY_BUFFER,buffer);
      ctx.bufferData(ctx.ARRAY_BUFFER,new Float32Array(vertices),ctx.STATIC_DRAW);
      ctx.enableVertexAttribArray(pos);ctx.vertexAttribPointer(pos,2,ctx.FLOAT,false,24,0);
      ctx.enableVertexAttribArray(shade);ctx.vertexAttribPointer(shade,4,ctx.FLOAT,false,24,8);
      ctx.enable(ctx.BLEND);ctx.blendFunc(ctx.ONE,ctx.ONE_MINUS_SRC_ALPHA);ctx.drawArrays(ctx.TRIANGLES,0,vertices.length/6);
      c.style.visibility='visible';root.dataset.mapRenderer='webgl';
    };
    const schedule=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(paint);};
    const lost=()=>{if(frame)cancelAnimationFrame(frame);frame=0;hide();};
    c.addEventListener('webglcontextlost',lost);
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(schedule):null;
    observer?.observe(root);window.addEventListener('resize',schedule);
    schedule();
    return()=>{disposed=true;if(frame)cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',schedule);c.removeEventListener('webglcontextlost',lost);release();hide();};
  },[revision]);
  return <canvas ref={ref} aria-hidden="true" data-journey-map-light style={{position:'absolute',inset:0,width:'100%',height:'100%',visibility:'hidden',pointerEvents:'none',zIndex:0}}/>;
}

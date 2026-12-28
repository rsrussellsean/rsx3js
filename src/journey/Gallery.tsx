"use client";
import {useState, useRef, type CSSProperties} from "react";
import Image from "next/image";
import {PROJECTS as projects} from "@/content/projects";

function Preview({i,slide=0}:{i:number,slide?:number}){
 const p=projects[i];
 return <Image width={1280} height={720} loading={slide?"eager":"lazy"} unoptimized alt={p.name+", screenshot "+(slide+1)} src={p.shots[slide]} draggable="false"/>;
}
export default function Gallery({active,zoom,paint,jump}:{active:number,zoom:number,paint:number,jump:(n:number)=>void}){
 const [detail,show]=useState(0),[slide,pick]=useState(0);
 const ref=useRef<HTMLDialogElement>(null);
 const origin=useRef<HTMLElement|null>(null);
 const project=projects[detail], count=project.shots.length;

 function open(i:number,btn:HTMLElement){
   origin.current=btn;show(i);pick(0);const el=ref.current!;
   el.showModal();
   const a=btn.getBoundingClientRect(),b=el.getBoundingClientRect();
   if(!matchMedia("(prefers-reduced-motion: reduce)").matches)el.animate([{transform:"translate("+(a.left+a.width/2-b.left-b.width/2)+"px,"+(a.top+a.height/2-b.top-b.height/2)+"px) scale("+a.width/b.width+")"},{transform:"none"}],{duration:400,easing:"cubic-bezier(.17,.8,.25,1)"});
 }
 return <>
  <div className="museum" style={{"--zoom":zoom,transform:"translate(calc(var(--pan) * var(--zoom)), "+(-17*zoom)+"%) scale("+(1+zoom**2*12)+")"} as CSSProperties}>
    <div className="paintroom"><div className="easel"><i style={{clipPath:"inset("+(100-paint*100)+"% 0 0)"}}/></div><i className="brush"/></div>
    <div className="exhibit" style={{opacity:1-zoom*4}}>
    <h2>Selected works</h2>
    {projects.map((p,i)=>{
     const offset=(i-active+6)%6;
     return <button key={p.slug} type="button" className={"gilt exhibitFrame pos"+offset} aria-label={"View "+p.name} onClick={e=>open(i,e.currentTarget)}>
       <Preview i={i}/><span className="plaque">{p.name}</span>
     </button>})}
    <div className="frameNav"><button aria-label="Previous project" onClick={()=>jump((active+5)%6)}>‹</button><div aria-live="polite"><b>{projects[active].name}</b><span>{active+1} / 6 · {projects[active].kind}</span></div><button aria-label="Next project" onClick={()=>jump((active+1)%6)}>›</button></div>
    </div>
  </div>
  <dialog ref={ref} aria-label={project.name} className="gilt details" onClick={e=>{if(e.target===ref.current)ref.current.close()}} onClose={()=>{origin.current?.focus({preventScroll:true})}}>
    <article>
     <button className="closeX" onClick={()=>ref.current?.close()} aria-label="Close project">×</button>
     <div className="detailImage"><Preview i={detail} slide={slide}/></div>
     <div className="caption"><span>{project.kind}</span>
     <h2>{project.name}</h2><p>{project.body}</p><small>{project.tools}</small>
     {count>1&&<div className="slides"><button aria-label="Previous screenshot" onClick={()=>pick((slide+count-1)%count)}>‹</button>{slide+1} / {count}<button aria-label="Next screenshot" onClick={()=>pick((slide+1)%count)}>›</button></div>}
     <a href={project.url} target="_blank" rel="noreferrer">Visit website</a>
     </div>
    </article>
  </dialog>
 </>
}

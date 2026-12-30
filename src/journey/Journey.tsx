"use client";
import dynamic from "next/dynamic";
import {useState,useRef,useEffect,useCallback,type PointerEvent} from "react";
import type {Orbit} from "./Station";
import {EDUCATION,EMAIL,GITHUB,JOBS,LINKEDIN,NAME,PANELS,SKILLS} from "@/content/profile";
import {END,frameStop,panelStop,sections,stops,timeline,span} from "./progress";
import Gallery from "./Gallery";
import Cafe from "./Cafe";
const Station=dynamic(()=>import("./Station"),{ssr:false});
const paths={
 github:"M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.85c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.86v2.77c0 .27.18.58.69.48A10 10 0 0 0 12 2",
 linkedin:"M3 3h18v18H3zm3 7v8h2.5v-8zm1.2-4.4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zm3.3 4.4v8H13v-4.2c0-2.45 3-2.6 3-.1V18h2.5v-4.9c0-4.1-4.1-3.9-5.5-2.2V10z",
 email:"M3 5h18v14H3z M3 6l9 7 9-7",
 resume:"M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6m-6 4h6",
 drag:"M4 13C-3 8 16 4 21 10c4 5-9 8-16 5m3-3-4 3 4 4",
 pin:"M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0 M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0"
};
function Icon({name}:{name:keyof typeof paths}){
 const fill=["github","linkedin"].includes(name);
 return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden fill={fill?"currentColor":"none"} fillRule="evenodd" stroke={fill?"none":"currentColor"} strokeWidth="1.6" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
function Time(){
 const [clock,set]=useState("");
 useEffect(()=>{const update=()=>set(new Date().toLocaleTimeString("en-US",{timeZone:"Asia/Manila",hour:"2-digit",minute:"2-digit",hour12:true}));update();const t=setInterval(update,10000);return()=>clearInterval(t)},[]);
 return <time>{clock} PHT</time>
}
const shards=["0 0,48% 0,32% 28%","0 0,32% 28%,0 58%","0 58%,32% 28%,55% 53%","0 58%,55% 53%,27% 100%,0 100%","27% 100%,55% 53%,70% 100%","32% 28%,48% 0,75% 0,55% 53%","75% 0,100% 0,100% 18%,55% 53%","55% 53%,100% 18%,100% 72%","55% 53%,100% 72%,100% 100%,70% 100%"];
function Anime({panel,slash}:{panel:number,slash:number}){
 const cut=span(slash,.32,1);
 return <div className="anime">
 {cut===0?<div className="panelArt" style={{transform:"scale("+(1+.065*slash)+")"}}/>:shards.map((s,i)=><div key={s} className="panelArt" style={{clipPath:"polygon("+s+")",transform:"translate("+(i<4?-1:1)*cut**2*(60+i%4*30)+"vw,"+(i%3-1)*cut**2*140+"vh) rotate("+(i%4-1.5)*cut*55+"deg)",opacity:1-cut**3}}/>)}
 <div className="dialogues" key={panel} style={{opacity:1-slash*4}}>
 {PANELS[panel].map((s,i)=><p key={s} className={"balloon b"+i}>{s}</p>)}
 </div>
 {slash===0&&<div className="leaves">{Array.from({length:12},(_,i)=><i key={i} style={{left:i*9+"%",animationDelay:-i*1.4+"s"}}/>)}</div>}
 {[0,1,2].map(i=><i className="cut" key={i} style={{transform:"rotate("+[-26,38,-9][i]+"deg) scaleX("+span(slash,.08*i,.08*i+.18)+")",opacity:1-span(slash,.31,.52)}}/>)}
 </div>
}
function Sound(){
 const ctx=useRef<AudioContext|null>(null);const [on,set]=useState(false);
 useEffect(()=>()=>{ctx.current?.close()},[]);
 function toggle(){
 if(on){ctx.current?.close();ctx.current=null;set(false);return}
 const c=new AudioContext();ctx.current=c;set(true);
 [110,164.81,220,277.18,329.63,493.88].forEach((f,i)=>{
 const o=c.createOscillator(),g=c.createGain(),v=c.createOscillator(),depth=c.createGain();
 o.frequency.value=f;g.gain.value=.012/(1+i*.5);v.frequency.value=.05+i*.019;depth.gain.value=g.gain.value*.9;
 v.connect(depth).connect(g.gain);o.connect(g).connect(c.destination);o.start();v.start();
 });
 }
 return <button className="sound" onClick={toggle} aria-pressed={on} aria-label="Ambient sound"><span>{[5,13,20,10,16,6].map((h,i)=><i key={i} style={{height:h,animationDelay:-i*.19+"s"}}/>)}</span><b>Sound {on?"on":"off"}</b></button>
}
export default function Journey(){
 const [p,set]=useState(0),[ready,setReady]=useState(false),[reduced,reduce]=useState(false),[moved,move]=useState(false);
 const [gl,enable]=useState<boolean|null>(null),[menu,toggle]=useState(false);
 const o=useRef<Orbit>({angle:0,height:0,velocity:0,react:0,x:0,y:0,enter:0,reduce:false});
 const drag=useRef<{x:number;y:number;first:number;firstY:number}|null>(null);
 const root=useRef<HTMLElement>(null),resume=useRef<HTMLDialogElement>(null);
 const unit=()=>Math.max(370,innerHeight*.72);
 const jump=useCallback((n:number,animate=false)=>{scrollTo({top:Math.max(370,innerHeight*.72)*n,behavior:animate&&!matchMedia("(prefers-reduced-motion: reduce)").matches?"smooth":"instant"});toggle(false)},[]);
 useEffect(()=>{
   const initial=requestAnimationFrame(()=>{enable(!!document.createElement("canvas").getContext("webgl2"));motion();resize();fromHash()});
   const query=matchMedia("(prefers-reduced-motion: reduce)");
   const motion=()=>{reduce(query.matches);o.current.reduce=query.matches;update()};
   const update=()=>{const val=scrollY/unit();set(val);o.current.enter=timeline(val,o.current.reduce).enter};
   let oldUnit=unit();
   const resize=()=>{
     const keep=scrollY/oldUnit;
     root.current!.style.height=(unit()*END+innerHeight)+"px";
     if(oldUnit!==unit())scrollTo({top:keep*unit(),behavior:"instant"});
     oldUnit=unit();update();
   };
   const fromHash=()=>{const key=location.hash.slice(1).toLowerCase(),i=sections.findIndex(s=>s.toLowerCase()===key);if(i>=0||key==="work")jump(stops[i<0?2:i])};

   addEventListener("resize",resize);addEventListener("scroll",update,{passive:true});addEventListener("hashchange",fromHash);query.addEventListener("change",motion);
   return()=>{cancelAnimationFrame(initial);removeEventListener("resize",resize);removeEventListener("scroll",update);removeEventListener("hashchange",fromHash);query.removeEventListener("change",motion)}
 },[o,jump]);
 const {section:s,panel,enter,slash,frame,zoom,paint}=timeline(p,reduced);
 // Keep per-frame orbit updates out of the React render loop.
 const sample=useCallback((dt?:number)=>{
   const camera=o.current;
   if(dt && camera.enter===0 && !camera.reduce){
     camera.angle+=camera.velocity*Math.min(dt*60,2);
     camera.velocity*=Math.exp(-dt*7);
   }else if(dt)camera.velocity=0;
   return camera;
 },[]);
 function rotate(e:PointerEvent){
   o.current.x=2*e.clientX/innerWidth-1;o.current.y=1-2*e.clientY/innerHeight;
   const d=drag.current;if(!d||!gl)return;
   const dx=e.clientX-d.x,dy=e.clientY-d.y;
   o.current.angle-=dx*.009;o.current.velocity=Math.max(-.11,Math.min(.11,-dx*.004));
   if(e.pointerType==="mouse")o.current.height=Math.min(1.8,Math.max(-.48,o.current.height+dy*.006));
   d.x=e.clientX;d.y=e.clientY;move(true)
 }
 function reset(){o.current.angle=o.current.velocity=o.current.height=0;move(false)}
 const next=()=>jump(s===0?stops[1]:s===1?panel===PANELS.length-1?stops[2]:panelStop(panel+1):s===2?frame===5?END:frameStop(frame+1):0,true);
 return <main ref={root} className={"journey world"+s}>
  <header className="mast">
   <a href="#home" className="mark" aria-label="RSX Home" onClick={()=>jump(0)}>RS<span>X</span></a>
   <nav aria-label="Main" className={menu?"open":""}>{sections.map((label,i)=><a key={label} aria-current={i===s?"page":undefined} href={"#"+label.toLowerCase()} onClick={()=>jump(stops[i])}>{label}</a>)}</nav>
   <button className="cv" onClick={()=>resume.current?.showModal()}><Icon name="resume"/>Résumé</button>
   <button className="menu" onClick={()=>toggle(!menu)} aria-expanded={menu} aria-label="Navigation">{menu?"×":"☰"}</button>
   <div className="track"><i style={{width:(p/END*100)+"%"}}/></div>
  </header>
  <div className="viewport">
   <section className="world contactWorld" aria-label="Contact" inert={s!==3} style={{visibility:p<10?"hidden":"visible"}}><Cafe near={p>5.5} shown={p>=10} here={s===3} gl={gl}/></section>
   <section className="world galleryWorld" aria-label="Projects" inert={s!==2} style={{visibility:p<4.55||zoom>=1?"hidden":"visible",opacity:1-span(zoom,.68,1)}}><Gallery active={frame} zoom={zoom} paint={paint} jump={i=>jump(frameStop(i))}/></section>
   <section className="world aboutWorld" aria-label="About and skills" inert={s!==1} style={{visibility:p<.42||s>1?"hidden":"visible"}}><Anime panel={panel} slash={slash}/></section>
   <section className="world landing" aria-label="Home" inert={s!==0} style={{visibility:s>0?"hidden":"visible",opacity:1-span(enter,.89,1)}}>
    <div className="constellation"/>
    <div className="hud" inert={enter>.25} style={{opacity:1-span(enter,.02,.32)}}>
     <h1><span>Russell Sean</span> <span>Gonzalve</span></h1>
     <div className="role"><small>Discipline</small>Full-Stack Engineer<br/>QA Automation</div>
     <div className="locale"><small>Based in</small>Cebu, Philippines<Time/></div>
     <div className="heroActions"><button onClick={()=>jump(stops[2])}>View projects</button><button onClick={()=>jump(END)}>Get in touch</button></div>
    </div>
    <div className="poster" style={{opacity:ready?0:1,transform:"translate(-50%,-50%) scale("+(1+enter*3)+")"}}/>
    <div className="live" style={{opacity:ready?1:0}}>{gl&&<Station active={s===0} sample={sample} ready={()=>setReady(true)} fail={()=>{enable(false);setReady(false)}}/>}</div>
    <div className="orbitArea" role="group" aria-label="Rotate workstation with arrow keys" tabIndex={0} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);o.current.velocity=0;drag.current={x:e.clientX,y:e.clientY,first:e.clientX,firstY:e.clientY}}} onPointerMove={rotate} onPointerCancel={()=>{drag.current=null;o.current.velocity=0}} onPointerUp={e=>{const d=drag.current;if(d&&Math.hypot(e.clientX-d.first,e.clientY-d.firstY)<5)o.current.react=performance.now()+1100;drag.current=null}} onDoubleClick={reset} onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){o.current.angle+=e.key==="ArrowLeft"?.22:-.22;move(true)}if(e.key==="Home")reset()}}/>
    {ready&&enter<.1&&<button className="rotateHint" onClick={()=>{if(moved)reset();else {o.current.angle=-.6;move(true)}}}><Icon name="drag"/>{moved?"Reset view":"Drag to rotate"}</button>}
   </section>
  </div>
  <footer className="dock">
    <div className="links"><a href={GITHUB} target="_blank" rel="noreferrer" aria-label="GitHub"><Icon name="github"/></a><a href={LINKEDIN} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Icon name="linkedin"/></a><a href={"mailto:"+EMAIL} aria-label="Email Russell"><Icon name="email"/></a></div>
    <button className="proceed" onClick={next}>{s!==3&&<i/>}{s===0?"Scroll to explore":s===1?panel===PANELS.length-1?"Draw the blade":"Keep reading":s===2?frame===5?"Enter the café":"Next frame":"Back to top"}</button>
    <Sound/>
  </footer>
  <dialog className="resumeSheet" ref={resume} aria-labelledby="resumeName"><button className="closeX" onClick={()=>resume.current?.close()} aria-label="Close résumé">×</button><h2 id="resumeName">{NAME}</h2><p>Cebu City, Philippines · <a href={"mailto:"+EMAIL}>{EMAIL}</a></p>
  <h3>Experience</h3>{JOBS.map(j=><div className="job" key={j.company}><b>{j.role}</b><p>{j.company} · {j.dates}</p><ul>{j.points.map(x=><li key={x}>{x}</li>)}</ul></div>)}
  <h3>Education</h3><p>{EDUCATION.degree} · {EDUCATION.school} · {EDUCATION.dates} · {EDUCATION.honour}</p>
  <h3>Skills</h3>{SKILLS.map(s=><p key={s.name}><b>{s.name}:</b> {s.items.join(", ")}</p>)}
  <button className="print" onClick={()=>window.print()}>Print or save PDF</button></dialog>
 </main>
}
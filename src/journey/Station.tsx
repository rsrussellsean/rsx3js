"use client";
import {Canvas,useFrame} from "@react-three/fiber";
import {useTexture} from "@react-three/drei";
import {Component,Suspense,useEffect,useRef,useMemo,type ReactNode} from "react";
import {MathUtils,PerspectiveCamera,Quaternion,Vector3,SRGBColorSpace,Group} from "three";
import RsxAvatar from "@/components/avatar/RsxAvatar";
import {Model} from "@/components/dev/look/props";
import {typingPose} from "@/components/dev/look/poses";
import {screenFrame} from "@/animations/laptopTimeline";
import {LAPTOP} from "@/config/introConfig";
import {span,smooth} from "./progress";

export type Orbit={angle:number,height:number,velocity:number,react:number,x:number,y:number,enter:number,reduce:boolean};
const screen=screenFrame({position:new Vector3(0,.6835,.4),rotation:new Quaternion(),open:LAPTOP.openAngle,screen:1});
const look=screen.center;
const sceneCenter=new Vector3(0,1.25,.07);
type Controls={sample:(dt?:number)=>Orbit;ready:()=>void};
function Room({sample,ready}:Controls){
 const baseArt=useTexture("/worlds/anime.webp");
 const foreground=useRef<Group>(null);
 const time=useRef(0),start=useRef(false);
 const art=useMemo(()=>{const map=baseArt.clone();map.colorSpace=SRGBColorSpace;map.needsUpdate=true;return map},[baseArt]);
 useEffect(()=>()=>art.dispose(),[art]);
 useFrame(({camera,clock,size},dt)=>{
   const o=sample(dt);
   if(!start.current){start.current=true;ready()}
   time.current=o.reduce?0:clock.elapsedTime;
   const cam=camera as PerspectiveCamera;
   const p=o.enter, aspect=size.width/size.height, mobile=aspect<=1.2;

   const theta=Math.atan2(Math.sin(o.angle),Math.cos(o.angle));
   const side=theta<0?-1:1;
   const turn=smooth(span(p,0,.61)),travel=smooth(span(p,.39,.97)),finish=smooth(span(p,.60,.98));
   const angle=MathUtils.lerp(theta,side*2.09,turn);
   const dist=(mobile?Math.max(9.7,5.85/aspect):Math.max(5.65,9.52/aspect))* (1-.66*travel);
   const y=1.61+o.height*(1-turn)+Math.sin(p*Math.PI)*.88;
   const eye=new Vector3(Math.sin(angle)*dist,y,Math.cos(angle)*dist);
   const end=look.clone().addScaledVector(screen.normal,Math.min(.47,.752/aspect)/.54*.83);
   eye.lerp(end,finish);
   const target=sceneCenter.clone();
   if(mobile)target.y-=.028*dist;
   target.lerp(look,smooth(span(p,.18,.81)));
   if(foreground.current)foreground.current.visible=p<.775;
   cam.position.copy(eye);cam.lookAt(target);cam.updateProjectionMatrix();
 },-2);
 return <>
 <hemisphereLight args={["#a8c6ff","#504465",.64]}/>
 <directionalLight position={[-2.4,3.6,4]} intensity={2.5} color="#fff0df"/>
 <directionalLight position={[3.5,2.6,-3]} intensity={4.2} color="#509bff"/>
 <directionalLight position={[-3.5,2.4,-3]} intensity={4.5} color="#2466ff"/>
 <pointLight position={[0,1.05,.48]} intensity={.27} distance={1.7} color="#a6d3ff"/>
 <Model name="desk"/><Model name="laptop" open at={[0,.6835,.4]}/>
 <mesh position={look.clone().addScaledVector(screen.normal,.003)} rotation={[LAPTOP.openAngle-Math.PI/2,Math.PI,0]}>
   <planeGeometry args={[.754,.473]}/><meshBasicMaterial map={art} toneMapped={false}/>
 </mesh>
 <group ref={foreground}>
 <Model name="throne"/>
 <RsxAvatar driver={()=>{
   const o=sample();
   const pose=typingPose(time.current);
   pose.face.yaw=o.x*8;pose.face.pitch-=o.y*4;
   if(o.react>performance.now()&&!o.reduce){pose.head=[-4,4,6];pose.face.smirk=1;pose.face.brow=1}
   return pose;
 }}/>
 </group>
 </>;
}
class SafeCanvas extends Component<{children:ReactNode;fail:()=>void},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){this.props.fail()}
 render(){return this.state.failed?null:this.props.children}
}
export default function Station({sample,active,ready,fail}:Controls & {active:boolean;fail:()=>void}){
 return <SafeCanvas fail={fail}><Canvas gl={{alpha:true,antialias:true}} dpr={[1,1.55]} frameloop={active?"always":"never"} camera={{fov:30,position:[0,1.61,4.17],near:.025,far:35}}>
 <Suspense fallback={null}><Room sample={sample} ready={ready}/></Suspense>
 </Canvas></SafeCanvas>
}

"use client";
import {useState,type FormEvent} from "react";
import {sendLetter} from "@/lib/mail";
import {EMAIL as address} from "@/content/profile";
export default function Cafe(){
 const [status,set]=useState(""),[copied,copy]=useState("Copy email");
 async function send(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(status==="sending")return;
   const form=e.currentTarget, fields=new FormData(form);
   const name=String(fields.get("name")).trim(),msg=String(fields.get("message")).trim();
   if(!name||!msg){set("empty");return}
   set("sending");
   try{
     await sendLetter({name,email:String(fields.get("email")),message:msg});
     form.reset();set("sent")
   }catch{set("failed")}
 }
 return <div className="coffee">
   <div className="cafeArt"><div className="snow">{Array.from({length:62},(_,i)=><i key={i} style={{left:(i*31%100)+"%",animationDelay:-i*.41+"s",animationDuration:4+i%8+"s"}}/>)}</div>
    <i className="steam"/><i className="lamp"/><i className="typingLight"/>
    {status==="sent"&&<div className="thanks">Thank you!</div>}
   </div>
   <form className="board" onSubmit={send} onInput={()=>{if(status!=="sending"&&status)set("")}}>
     <h2>Get in touch</h2><div className="cup">☕</div>
     <label>Name<input required autoComplete="name" name="name" maxLength={90}/></label>
     <label>Email<input type="email" required autoComplete="email" name="email" maxLength={200}/></label>
     <label>Message<textarea name="message" required maxLength={3500} rows={3}/></label>
     <button className="send" disabled={status==="sending"}>{status==="sending"?"Sending…":status==="sent"?"Sent!":"Send message"}</button>
     <div role="status">{status==="failed"&&<>Delivery failed. <a href={"mailto:"+address}>Email me directly</a></>}{status==="empty"&&"Please fill out every field."}{status==="sent"&&"Message accepted. Thanks!"}</div>
     <div className="direct"><a href={"mailto:"+address}>{address}</a><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(address);copy("Copied!");setTimeout(()=>copy("Copy email"),2500)}catch{copy("Select the email")}}}>{copied}</button></div>
   </form>
 </div>
}
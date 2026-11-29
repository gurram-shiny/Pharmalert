import {useEffect,useRef,useState} from 'react';
import type {Analysis,Substance} from '@pharmalert/interaction-engine';

type Result={message:string;candidates:{quote:string;ingredient:string;version:string;source:string;origin:string;id:string}[]};
export function medicinePairs(items:Substance[],report:Analysis|null){
  const names=[...new Set(items.filter(x=>x.kind==='medicine'&&x.name.trim()).map(x=>x.name.trim()))];
  return names.flatMap((left,i)=>names.slice(i+1).filter(right=>!report?.pairs.some(p=>p.status==='matched'&&
    ((p.left===left&&p.right===right)||(p.left===right&&p.right===left)))).map(right=>[left,right]));
}
export function useLabelReview(endpoint:string){
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[result,setResult]=useState<Result|null>(null);
  const current=useRef<AbortController|null>(null);
  useEffect(()=>()=>{current.current?.abort();current.current=null;},[]);
  async function run(pair:string[]){
    current.current?.abort();
    const controller=new AbortController();
    current.current=controller;
    setBusy(true);setResult(null);
    const timer=setTimeout(()=>controller.abort(),110000);
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ingredients:pair}),signal:controller.signal});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'Label search failed.');
      if(!Array.isArray(data.candidates)||typeof data.message!=='string')throw Error('Invalid label search response.');
      if(current.current===controller)setResult({...data,message:pair.join(' + ')+': '+data.message});
    }catch(error){
      if(current.current===controller)setResult({candidates:[],message:error instanceof TypeError?'Local label search is unavailable. Start the laptop label-search service.':error instanceof Error?error.message:'Label search failed.'});
    }finally{clearTimeout(timer);if(current.current===controller)setBusy(false);}
  }
  return {open,setOpen,busy,result,run};
}

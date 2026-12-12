/* Evidence-based, local learning suggestions. No diagnosis or inferred mastery. */
(() => {
 "use strict";
 const skill=(id,title)=>({type:"skill",id,title,chapter:id.split("-")[0]});
 const mission=(id,title)=>({type:"mission",id,title});
 const tracks={
  image:{label:"Image AI",items:[mission("segmentation","Validate a segmentation"),skill("I01-G01","NumPy pixel arrays"),skill("I02-G01","Crop an image"),skill("I05-G04","Threshold a mask"),skill("I06-G02","Count connected objects"),skill("I10-G04","Measure annotation overlap"),skill("A02-G05","Test parameter sensitivity"),mission("exopher","Quantify exophers"),skill("L01-G03","Split biological groups"),mission("ml","Evaluate a classifier")]},
  models:{label:"Machine learning",items:[mission("ml","Evaluate a classifier"),skill("L01-G01","Choose the biological unit"),skill("L01-G02","Detect data leakage"),skill("L01-G03","Split biological groups"),skill("L01-G04","Fit preprocessing safely"),skill("L02-G01","Compare a baseline"),skill("L03-G02","Measure sensitivity"),skill("L03-G03","Explore a probability cutoff")]},
  python:{label:"Python",items:[skill("P01-G01","Run a Python script"),skill("P01-G02","Use variables"),skill("P01-G03","Calculate units"),skill("P03-G01","Index a list"),skill("P03-G04","Summarize counts"),skill("P04-G03","Find duplicate IDs"),skill("P05-G01","Return a function value"),mission("exopher","Quantify exophers")]},
  sequence:{label:"Genomics",items:[skill("N01-G01","Validate bases"),skill("N01-G02","Calculate GC fraction"),skill("N01-G03","Reverse-complement DNA"),skill("N02-G02","Parse FASTA"),skill("N02-G04","Read Phred scores"),skill("N03-G02","Trim low-quality bases"),skill("N03-G03","Count k-mers"),skill("N04-G02","Calculate read coverage"),skill("N04-G04","Normalize feature counts")]}
 };
 const weak=new Set(["guided","needs_review","skipped"]);
 function evidence(item,records,missions){
  if(item.type==="mission"){const m=missions[item.id];return m==="Completed"?"done":m&&m!=="New"?"started":"new";}
  const v=records[item.id+":prove"],a=records[item.id+":apply"];
  if(v&&String(v.status).endsWith("passed"))return "done";
  if(weak.has(v?.status)||weak.has(a?.status))return "review";
  if(a&&String(a.status).endsWith("passed"))return "transfer";
  return "new";
 }
 function recommend(track,records={},missions={},now=Date.now()){
  const items=tracks[track]?.items||tracks.image.items;
  // Continue an unfinished mission before starting another unrelated task.
  const unfinished=items.find(x=>x.type==="mission"&&evidence(x,records,missions)==="started");
  if(unfinished)return {...unfinished,reason:"Continue your mission"};
  const review=items.find(x=>{
   if(x.type!=="skill")return false;
   const v=records[x.id+":prove"],a=records[x.id+":apply"],r=v||a;
   if(!r)return false;
   const age=now-Date.parse(r.last_attempt||"");
   return weak.has(r.status)&&r.status!=="skipped"&&Number.isFinite(age)&&age>=86400000;
  });
  if(review)return {...review,reason:"A short refresher",review:true};
  const item=items.find(x=>evidence(x,records,missions)!=="done");
  if(item){const state=evidence(item,records,missions);return {...item,reason:state==="transfer"?"Try fresh data":state==="review"?"Revisit this skill":item.type==="mission"?"Start a research mission":"Next useful skill",review:state==="review"||state==="transfer"};}
  const due=items.find(x=>x.type==="skill"&&now-Date.parse(records[x.id+":prove"]?.last_attempt||"")>=7*86400000);
  if(due)return {...due,reason:"Refresh a practiced skill",review:true};
  return null;
 }
 globalThis.BioPythonNavigator=Object.freeze({tracks,evidence,recommend});
})();

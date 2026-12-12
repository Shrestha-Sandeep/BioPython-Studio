/* A small independent mission player inside the existing Arcade shell. */
(() => {
 "use strict";
 const lib=globalThis.BioPythonMissions;
 const KEY="biopython.arcade-missions.v1";
 let state={active:null,records:{}};
 try{const x=JSON.parse(localStorage.getItem(KEY)||"null");if(x&&typeof x.records==="object"&&x.records)state={active:lib.missions.some(m=>m.id===x.active)?x.active:null,records:x.records};}catch{}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}};
 const get=id=>lib.missions.find(m=>m.id===id);
 const record=id=>state.records[id]??={index:0,steps:{},finished:false};
 const active=()=>get(state.active);
 const start=(id,restart=false)=>{if(!get(id))return false;if(restart)delete state.records[id];record(id);state.active=id;save();return true;};
 const leave=()=>{state.active=null;save();};
 function status(id){const m=get(id),r=state.records[id];return !m||!r?"New":r.finished?"Completed":Math.min(m.steps.length,Object.values(r.steps||{}).filter(x=>x?.done).length)+"/"+m.steps.length+" explored";}
 function draw(ctx){
  const {content,footer,node,button,title,p,pre,next,redraw,exit}=ctx;
  const m=active();if(!m)return;
  const r=record(m.id);r.index=Math.max(0,Math.min(m.steps.length,Number.isInteger(r.index)?r.index:0));r.steps??={};
  const item=m.steps[r.index];const a=item?(r.steps[item.id]??={attempts:0,answer:item.kind==="select"||["segmentation","classifier"].includes(item.kind)?[]:null,done:false}):null;
  const rows=(entries,parent=content)=>{const box=node("div","pa-mission-table");for(const [k,v] of entries){const line=node("div","pa-mission-row");line.append(node("span","",k),node("strong","",String(v)));box.append(line);}parent.append(box);return box;};
  const note=(message,error=false)=>{const f=node("p","pa-feedback",message);f.setAttribute("role","status");if(error)f.dataset.error="";content.append(f);};
  function advance(){if(!a?.done)return;r.index++;if(r.index===m.steps.length)r.finished=true;save();redraw(true);}
  function commit(value){if(a.done)return;a.answer=value;a.attempts++;a.correct=lib.assess(item,value);if(a.correct)a.done=true;save();redraw(false);}
  function showAnswer(){a.assisted=true;a.done=true;a.correct=false;save();redraw(false);}
  if(!item||r.finished){
   title("MISSION SUMMARY · "+m.tag,m.outcome);
   p("Worked through "+m.steps.length+" connected steps using the same synthetic dataset.");
   const s=lib.summary(m.id);rows(s.rows);p(s.limit,"pa-small");
   const independent=Object.values(r.steps).filter(x=>x.done&&x.correct&&!x.assisted&&x.attempts===1).length;
   p(independent+" / "+m.steps.length+" steps completed on the first attempt without a revealed answer. This is local activity evidence, not a mastery score.","pa-small");
   const details=node("details");details.append(node("summary","","Reproduce the example in Python"),node("pre","", "# Synthetic teaching data; not a research conclusion.\n"+lib.scripts[m.id]));content.append(details);
   button(content,"Save example script",()=>{const blob=new Blob(["# Synthetic teaching data\n"+lib.scripts[m.id]+"\n"],{type:"text/x-python;charset=utf-8"});const url=URL.createObjectURL(blob);const link=node("a");link.href=url;link.download="biopython-"+m.id+"-mission.py";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
   next("Back to learning path",exit);
   button(content,"Repeat mission",()=>{start(m.id,true);redraw(true);});return;
  }
  title(m.title+" · "+(r.index+1)+"/"+m.steps.length,item.title);
  p(item.context);
  if(r.index===0){const d=node("details");d.append(node("summary","","Dataset and scientific goal"),node("p","pa-small",m.data));content.append(d);}
  if(item.kind==="choice"){
   const choices=node("div","pa-choice-group");
   item.options.forEach((v,i)=>{const b=button(choices,v,()=>commit(i));b.className="pa-choice";b.disabled=a.done;b.setAttribute("aria-pressed",String(a.answer===i));if(a.attempts&&a.answer===i)b.dataset.selected=a.correct?"correct":"retry";});
   content.append(choices);
   if(!a.done){const b=next("Choose an answer",()=>{});b.disabled=true;}
  }else if(item.kind==="select"){
   let selected=Array.isArray(a.answer)?[...a.answer]:[];
   const group=node("div","pa-choice-group"),n=node("p","pa-small");let check;
   function paint(){group.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String(selected.includes(i))));n.textContent=selected.length+" selected";if(check)check.disabled=!selected.length||a.done;}
   item.options.forEach((v,i)=>{const b=button(group,v,()=>{selected=selected.includes(i)?selected.filter(x=>x!==i):[...selected,i];a.answer=[...selected];a.attempts=0;a.correct=null;save();paint();});b.className="pa-choice";b.disabled=a.done;});
   content.append(group,n);if(!a.done)check=next("Check selection",()=>commit(selected));paint();
  }else if(item.kind==="counts"){
   const x=lib.exopherReport();rows(x.totals.map(([animal,group,value])=>[animal+" · "+group,value]));
   const chart=node("div","pa-mission-bars");for(const [g,v] of Object.entries(x.groups)){const bar=node("div","pa-mission-bar");const track=node("div","pa-mission-track"),fill=node("div","pa-mission-fill");fill.style.width=(v.mean/6*100)+"%";track.append(fill);bar.append(node("span","",g+" · n="+v.n),track,node("strong","",String(v.mean)));chart.append(bar);}content.append(chart);
   if(!a.done)next("Interpret the comparison",()=>commit("reviewed"));
  }else if(item.kind==="segmentation"||item.kind==="classifier"){
   const isSeg=item.kind==="segmentation", values=isSeg?lib.cutoffs:[30,50,75];const explored=new Set(Array.isArray(a.answer)?a.answer:[]);
   let selected=values.includes(a.selected)?a.selected:values[0];
   const options=node("div","pa-options"),visual=node("div","pa-lab-visual"),counter=node("p","pa-small");let check;
   function paint(){
    visual.replaceChildren();options.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String(values[i]===selected)));
    if(isSeg){
     const x=lib.segmentation(selected);const pair=node("div","pa-threshold-grid");
     for(const [name,mode] of [["Source intensity","source"],["Annotation / prediction","overlay"]]){const col=node("div","pa-pixel-col"),grid=node("div","pa-pixels pa-mission-pixels");grid.style.gridTemplateColumns="repeat(5,1fr)";grid.setAttribute("role","img");grid.setAttribute("aria-label",name);lib.image.flat().forEach((v,i)=>{const c=node("span");if(mode==="source")c.style.background="rgb("+v+","+v+","+v+")";else {const t=lib.truth.includes(i),p=x.predicted.includes(i);c.style.background=t&&p?"#67e2b2":t?"#648cc8":p?"#d3a26b":"#182630";}grid.append(c);});col.append(node("p","pa-small",name),grid);pair.append(col);}visual.append(pair,node("p","pa-small","Green: overlap · Blue: missed annotation · Amber: extra prediction"));
     rows([["IoU",x.iou.toFixed(3)],["True positive pixels",x.tp],["False positive / false negative",x.fp+" / "+x.fn]],visual);
    }else{
     const x=lib.classify(selected/100);rows(lib.testAnimals.map(an=>["Animal "+an.id+" · "+(an.label?"positive":"negative"),an.score.toFixed(2)+" → "+(an.score>=selected/100?"positive":"negative")]),visual);
     rows([["TP / FP / TN / FN",[x.tp,x.fp,x.tn,x.fn].join(" / ")],["Observed accuracy",Math.round(x.accuracy*100)+"%"]],visual);
    }
    counter.textContent=explored.size+" / "+values.length+" candidates inspected";if(check)check.disabled=explored.size!==values.length;
   }
   for(const v of values){const b=button(options,isSeg?String(v):(v/100).toFixed(2),()=>{selected=v;if(!a.done){explored.add(v);a.answer=[...explored];a.selected=v;save();}paint();});b.setAttribute("aria-pressed",String(v===selected));}
   content.append(options,visual,counter);if(!a.done){explored.add(selected);a.answer=[...explored];a.selected=selected;save();check=next("Compare results",()=>commit([...explored]));}paint();
  }
  if(a.done){note(a.assisted?"Explanation revealed. "+item.feedback:item.feedback);if(a.assisted&&item.kind==="choice")p("Answer: "+item.options[item.correct],"pa-small");if(a.assisted&&item.kind==="select")p("Answer: "+item.correct.map(i=>item.options[i]).join("; "),"pa-small");next(r.index+1===m.steps.length?"View mission result":"Next research step",advance);}
  else if(a.attempts&&!a.correct){note("Not quite. Inspect the same evidence and try again.",true);button(content,"Reveal explanation",showAnswer);}
  button(content,"Save & return to path",exit);
 }
 function back(){const m=active();if(!m)return false;const r=record(m.id);if(r.index===0)return false;if(r.finished){r.finished=false;r.index=m.steps.length-1;}else r.index--;save();return true;}
 globalThis.BioPythonMissionPlayer=Object.freeze({active,start,leave,status,draw,back,position:()=>{const m=active();if(!m)return null;const r=record(m.id);return {index:Math.min(r.index+1,m.steps.length),total:m.steps.length,finished:r.finished};}});
})();

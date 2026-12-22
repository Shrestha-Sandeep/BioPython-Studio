/* Progressive Arcade: the existing curriculum and Python adapter are authoritative. */
"use strict";
(() => {
 const $=id=>document.getElementById(id);
 const api=()=>window.BioPythonArcadeCourse;
 const key="biopython.progressive-arcade.v1";
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(key)||"{}")||{};}catch{}
 let active=false, current=null, session=null, goalKey="", inTransition=false, busy=false, result=null, editor=null, activeBuilder=null;
 const stages=["discover","concept","practice","transfer","result","complete"];
 const legacyStages=["intro","predict","reveal","chapterEnd","topics","paused"];
 const paceKey="biopython.arcade-pace.v1";
 const modes={quick:{label:"Quick",target:1,description:"One meaningful interaction"},focus:{label:"Focus",target:3,description:"Three connected interactions"},deep:{label:"Deep dive",target:Infinity,description:"Self-paced, no checkpoint"}};
 let pace={mode:"quick",done:[]};
 try{const p=JSON.parse(localStorage.getItem(paceKey)||"null");if(p&&modes[p.mode]&&Array.isArray(p.done))pace={mode:p.mode,done:p.done.filter(x=>typeof x==="string")};}catch{}
 function savePace(){try{localStorage.setItem(paceKey,JSON.stringify(pace));}catch{}}
 function recordActivity(name){const id=goalKey+":"+name;if(!pace.done.includes(id)){pace.done.push(id);savePace();}}
 function phaseFor(step,g){return step==="transfer"?"prove":step==="practice"?(hasCheck(g,"apply")?"apply":"learn"):["discover","intro","concept","predict","reveal"].includes(step)?"learn":null;}
 const root=document.createElement("main");root.id="progressive-arcade";root.hidden=true;root.setAttribute("aria-label","Arcade Classic");
 const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
 const header=node("header","pa-header"),head=node("div","pa-headline"),back=node("button","","←"),position=node("span","pa-small"),topics=node("button","","Path"),studio=node("button","","Studio");
 back.setAttribute("aria-label","Previous step");head.append(back,position,topics,studio);
 const progress=node("progress");progress.max=6;progress.setAttribute("aria-label","Interaction progress");header.append(head);
 const arcadeSwitch=node("nav","arcade-switch");
 arcadeSwitch.setAttribute("aria-label","Arcade modes");
 const classic=node("span","","Arcade Classic");
 classic.setAttribute("aria-current","page");
 const quest=node("a","","Specimen Quest");
 quest.href="./p01-arcade.html";
 const start=node("a","","Start here");
 start.href="./p01-arcade.html?start=1";
 const askAI=node("button","pa-ask-ai","Ask AI");
 askAI.type="button";
 askAI.onclick=()=>window.BioPythonTutor.open(window.BioPythonTutor.studio());
 arcadeSwitch.append(classic,quest,start,askAI);
 header.append(arcadeSwitch,progress);
 const scroll=node("section","pa-scroll"),content=node("div","pa-content"),footer=node("footer","pa-footer");scroll.append(content);root.append(header,scroll,footer);document.body.append(root);
 const snapshot=()=>api()?.snapshot();
 const missionPlayer=()=>window.BioPythonMissionPlayer;
 const navigator=()=>window.BioPythonNavigator;
 const navKey="biopython.arcade-navigator.v1";
 let focusTrack="image",pathPanel="main";
 try{const x=JSON.parse(localStorage.getItem(navKey)||"null");if(navigator()?.tracks[x?.track])focusTrack=x.track;}catch{}
 function setTrack(id){if(!navigator()?.tracks[id])return;focusTrack=id;try{localStorage.setItem(navKey,JSON.stringify({track:id}));}catch{};pathPanel="main";render(true);}
 function navRecords(){const all={};for(const c of api().chapters()){try{const stored=JSON.parse(localStorage.getItem("biopython."+c.id.toLowerCase()+".v1")||"null");Object.assign(all,stored?.progress||{});}catch{}}Object.assign(all,snapshot()?.records||{});return all;}
 function recommendation(){const ms={};for(const m of window.BioPythonMissions?.missions||[])ms[m.id]=missionPlayer().status(m.id);return navigator()?.recommend(focusTrack,navRecords(),ms);}
 async function openRecommendation(item){if(!item||busy)return;if(item.type==="mission"){startMission(item.id);return;}const before=snapshot();if(!before)return;
  if(session.step==="topics"){session.step=session.returnStep||"discover";persist();}
  if(item.chapter!==before.chapterId){busy=true;render();try{await api().selectChapter(item.chapter);}finally{busy=false;}}
  const s=snapshot();const n=s?.goals.findIndex(g=>g.id===item.id)??-1;
  if(s?.chapterId!==item.chapter||n<0){openTopics();feedback("Could not open this skill. Try again.",true);return;}
  if(n!==s.goalIndex)api().selectGoal(n);
  if(item.review)startPractice(true);else if(session.step==="complete"||session.step==="chapterEnd"||session.step==="topics")transition("discover",{phase:"learn"});else{const desired=phaseFor(session.step,snapshot().goal);if(desired&&snapshot().phase!==desired)transition(session.step,{phase:desired});else render(true);}
 }
 function exitMission(){missionPlayer()?.leave();pathPanel="main";if(session.step!=="topics")openTopics();else render(true);}
 function startMission(id){if(busy)return;if(missionPlayer()?.start(id))render(true);}
 function persist(){if(!goalKey||!session)return;saved[goalKey]=session;try{localStorage.setItem(key,JSON.stringify(saved));}catch{}}
 function button(parent,label,fn,primary=false){const b=node("button",primary?"pa-primary":"",label);b.type="button";b.disabled=busy;b.addEventListener("click",fn);parent.append(b);return b;}
 function p(text,cls=""){if(text)content.append(node("p",cls,String(text).replace(/\*\*/g,"")));}
 function pre(text){if(text)content.append(node("pre","",text));}
 function title(kicker,text){p(kicker,"pa-kicker");const h=node("h1","",text);h.tabIndex=-1;content.append(h);}
 function next(label,fn){return button(footer,label,fn,true);}
 function transition(stage,{phase,reset=false}={}){
  if(busy)return;if(stage!=="paused"&&pace.done.length>=modes[pace.mode].target){pace.done=[];savePace();}result=null;if(phase&&snapshot()?.phase!==phase)session.inlinePassed=false;session.step=stage;if(reset)session.chunk=0;persist();
  inTransition=true;try{if(phase&&snapshot()?.phase!==phase)api().selectPhase(phase);}finally{inTransition=false;}
  render(true);
 }
 const hasCheck=(g,phase)=>Boolean(g.phases?.[phase]?.public_checks?.length);
 function startPractice(direct=false){
  const g=snapshot().goal;
  if(direct&&hasCheck(g,"prove"))transition("transfer",{phase:"prove"});
  else if(hasCheck(g,"apply"))transition("practice",{phase:"apply"});
  else if(hasCheck(g,"prove"))transition("transfer",{phase:"prove"});
  else transition("practice",{phase:"learn"});
 }
 function feedback(message,error=false){const f=node("p","pa-feedback",message);f.setAttribute("role","status");if(error)f.dataset.error="";content.append(f);}
 function showTutorial(){
  const source=$("course-arcade-example");
  if(!source?.dataset.tutorial){source?.click();feedback("The chapter tutorial is loading. Try again shortly.");return;}
  if(["practice","transfer"].includes(session.step))api().markHelp();
  window.BioPythonExamples?.open(source.dataset.tutorial,document.activeElement);
 }
 function support(g,snap){
  const d=node("details"),sum=node("summary","","Help and example");d.append(sum);
  let count=0;const hints=g.hints?.[snap.phase]||[];
  const hint=node("p","pa-small");d.append(hint);
  const controls=node("div","pa-options");
  button(controls,"Reveal hint",()=>{api().markHelp();hint.textContent=hints[Math.min(count++,hints.length-1)]||g.why||"Review the supplied inputs and required output.";});
  button(controls,"Watch tutorial",showTutorial);
  button(controls,"Explain concept",()=>{api().markHelp();hint.textContent=(g.explain?.[0]||g.why||"").replace(/\*\*/g,"");});
  d.append(controls);content.append(d);
 }
 function selectNext(skip=false){
  if(busy)return;const s=snapshot();if(skip)api().skip();
  if(s.goalIndex+1<s.goalCount){api().selectGoal(s.goalIndex+1);}
  else {session.step="chapterEnd";persist();render(true);}
 }
 function invalidateCodeResult(){
  result=null;session.inlinePassed=false;persist();content.querySelector(".pa-inline-result")?.remove();
 }
 function builderState(g,phase,t,draft){
  const lib=window.BioPythonCodeBuilder,puzzle=lib?.catalog[g.id+":"+phase];if(!puzzle||!hasCheck(g,phase))return null;
  session.builders??={};const b=session.builders[phase]??={answers:[],cursor:0,mode:null,lastCode:null};
  b.answers=lib.clean(puzzle,b.answers);
  // Never replace a custom draft with a scaffold. Only allow the original or a generated draft.
  const original=draft.trim()===(t.starter_code||"").trim()||!draft.trim();
  const owned=b.lastCode!==null&&draft===b.lastCode;
  if(!original&&!owned){b.mode="editor";return {puzzle,b,eligible:false,lib};}
  if(!b.mode)b.mode=phase==="apply"?"tap":"editor";
  return {puzzle,b,eligible:true,lib};
 }
 function renderBuilder(builder,g,phase){
  const {puzzle,b,lib}=builder;activeBuilder=builder;
  if(!busy&&!b.helpMarked){api().markHelp();b.helpMarked=true;persist();}
  const missing=b.answers.findIndex(x=>x===null);
  const count=puzzle.slots.length;b.cursor=Math.max(0,Math.min(count-1,Number.isInteger(b.cursor)?b.cursor:0));
  const complete=missing<0;
  if(session.inlinePassed&&session.checkedDraft!==lib.assemble(puzzle,b.answers)){invalidateCodeResult();}
  const box=node("div","pa-builder");
  const strip=node("div","pa-builder-strip");
  for(let i=0;i<count;i++){const choice=button(strip,String(i+1)+(b.answers[i]?" ✓":""),()=>{b.cursor=i;persist();render(false);});choice.setAttribute("aria-label","Code blank "+(i+1)+(b.answers[i]?", filled":", empty"));choice.setAttribute("aria-pressed",String(i===b.cursor));}
  box.append(strip);
  const code=node("pre","pa-builder-code",lib.assemble(puzzle,b.answers,true));box.append(code);
  if(!session.inlinePassed){
   const q=puzzle.slots[b.cursor];box.append(node("p","pa-builder-question",q.question));
   const options=node("div","pa-choice-group pa-code-options");
   for(const option of lib.options(puzzle,b.cursor,g.id+":"+phase)){const choice=button(options,option,()=>{b.answers[b.cursor]=option;invalidateCodeResult();const nextEmpty=b.answers.findIndex(x=>x===null);if(nextEmpty>=0)b.cursor=nextEmpty;persist();render(false);});choice.className="pa-choice";choice.setAttribute("aria-pressed",String(b.answers[b.cursor]===option));}
   box.append(options);
   if(complete)box.append(node("p","pa-small","Ready to test with real Python."));
  }
  content.append(box);
  const alternatives=node("div","pa-builder-alternatives");
  button(alternatives,"Write code instead",()=>{b.mode="editor";invalidateCodeResult();persist();render(true);});
  if(complete&&!session.inlinePassed)button(alternatives,"Clear selections",()=>{b.answers=puzzle.slots.map(()=>null);b.cursor=0;invalidateCodeResult();persist();render(false);});
  content.append(alternatives);
 }
 function renderCodeAction(){
  const s=snapshot();if(!s?.goal||!["practice","transfer"].includes(session.step))return;
  footer.querySelector(".pa-primary")?.remove();
  const g=s.goal,phase=s.phase;
  const codeReady=!activeBuilder||activeBuilder.lib.assemble(activeBuilder.puzzle,activeBuilder.b.answers)!==null;
  const primary=next(busy?"Running Python…":session.inlinePassed?(phase==="apply"&&hasCheck(g,"prove")?"Try fresh data":"Next skill"):activeBuilder&&!codeReady?"Fill the blanks":hasCheck(g,phase)?"Run & check":"Run Python",()=>{
   if(session.inlinePassed){session.inlinePassed=false;persist();if(phase==="apply"&&hasCheck(g,"prove"))transition("transfer",{phase:"prove"});else transition("complete");}
   else execute(hasCheck(g,phase),false);
  });
  if(!codeReady&&!session.inlinePassed)primary.disabled=true;
  footer.prepend(primary);
 }
 function resultView(){
  if(!result)return;
  feedback(result.message,!result.ok);
  if(result.output){const details=node("details");details.append(node("summary","","Run details"),node("pre","",result.output));content.append(details);}
  for(const src of result.figures||[]){if(typeof src==="string"&&src.startsWith("data:image/png;base64,")){const img=node("img","pa-image");img.src=src;img.alt="Scientific figure produced by Python";content.append(img);}}
 }
 function showCheckpoint(parent){
  const limit=modes[pace.mode].target;
  if(!Number.isFinite(limit)||pace.done.length<limit)return;
  const panel=node("div","pa-checkpoint pa-quiet-checkpoint");panel.append(node("span","pa-small","Progress saved"));
  button(panel,"Pause here",()=>{session.pauseStep=session.step;session.step="paused";persist();render(true);});parent.append(panel);
 }
 function showDiscovery(g,s){
  const a=window.BioPythonDiscovery?.catalog[g.id];
  title(s.chapterId+" · "+g.title,a?.prompt||g.worked_example?.predict||"What do you expect?");
  // Keep the solution out of the prompt. Reveal the motivation only after an interaction.
  if(!a){const context=node("p","pa-small",g.why||"");content.append(context);}
  const reveal=node("div","pa-reveal");let revealed=false;
  const actions=node("div","pa-options");
  function finish(){
    session.discovered=true;persist();recordActivity("discover");render(false);
    requestAnimationFrame(()=>content.querySelector(".pa-reveal")?.scrollIntoView({block:"nearest",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
  }
  if(a?.kind==="choice"){
    pre(a.stimulus);
    const group=node("div","pa-choice-group");group.setAttribute("role","group");group.setAttribute("aria-label","Choose an answer");
    a.choices.forEach((label,i)=>{
      const b=button(group,label,()=>{session.choice=i;finish();});
      b.className="pa-choice";b.setAttribute("aria-pressed",String(session.choice===i));
      if(session.discovered&&session.choice===i)b.dataset.selected=window.BioPythonDiscovery.evaluateChoice(a,i)?.correct?"correct":"retry";
    });content.append(group);
    if(session.discovered&&Number.isInteger(session.choice)){
      const answer=window.BioPythonDiscovery.evaluateChoice(a,session.choice);
      if(answer){const f=node("p","pa-feedback",answer.message);f.setAttribute("role","status");if(!answer.correct)f.dataset.error="";reveal.append(f);}
      revealed=true;
    }
  }else if(["order","select","pixels"].includes(a?.kind)){
    const lib=window.BioPythonDiscovery;
    const isOrder=a.kind==="order",isPixels=a.kind==="pixels";
    let picked=Array.isArray(session.picked)?session.picked.filter(Number.isInteger):[];
    const options=isOrder?a.steps:isPixels?a.grid.flat().map(String):a.choices;
    p(a.stimulus||a.note,"pa-small");
    const holder=node("div",isPixels?"pa-pick-grid":"pa-choice-group");
    if(isPixels)holder.style.gridTemplateColumns="repeat("+a.grid[0].length+",minmax(0,1fr))";
    const selection=node("p","pa-selection");
    const check=next("Check",()=>{session.answerCorrect=lib.assess(a,picked);finish();});
    function update(){
      session.picked=[...picked];session.discovered=false;session.answerCorrect=null;persist();
      holder.querySelectorAll("button").forEach((b,i)=>{const j=picked.indexOf(i);b.setAttribute("aria-pressed",String(j>=0));b.textContent=isOrder&&j>=0?(j+1)+". "+options[i]:options[i];});
      selection.textContent=isOrder?(picked.length?picked.map(i=>options[i]).join(" → "):"Tap steps in order. Tap again to remove."):(picked.length+" selected");
      check.disabled=isOrder?picked.length!==options.length:picked.length===0;
    }
    options.forEach((value,i)=>{const b=button(holder,value,()=>{const j=picked.indexOf(i);if(j>=0)picked.splice(j,1);else picked.push(i);if(session.discovered){session.picked=[...picked];session.discovered=false;session.answerCorrect=null;persist();render(false);}else update();});b.className=isPixels?"pa-pixel-button":"pa-choice";if(isPixels)b.setAttribute("aria-label","Row "+(Math.floor(i/a.grid[0].length))+", column "+(i%a.grid[0].length)+", value "+value);});
    content.append(holder,selection);
    if(session.discovered){
      holder.querySelectorAll("button").forEach((b,i)=>{const j=picked.indexOf(i);b.setAttribute("aria-pressed",String(j>=0));if(isOrder&&j>=0)b.textContent=(j+1)+". "+options[i];});
      selection.textContent=isOrder?picked.map(i=>options[i]).join(" → "):picked.length+" selected";
      const f=node("p","pa-feedback",(session.answerCorrect?"Correct. ":"Not quite. ")+a.feedback);if(!session.answerCorrect)f.dataset.error="";reveal.append(f);
      if(!session.answerCorrect){const correct=isOrder?a.solution.map(i=>options[i]).join(" → "):isPixels?a.correct.map(i=>"("+Math.floor(i/a.grid[0].length)+", "+(i%a.grid[0].length)+")").join(", "):a.correct.map(i=>options[i]).join("; ");reveal.append(node("p","pa-small","Expected: "+correct));}
      check.remove();revealed=true;
    }else update();
  }else if(["contrast","quality","classifier","overlap","groups"].includes(a?.kind)){
    const lib=window.BioPythonDiscovery;
    const panel=node("div","pa-lab");const summary=node("p","pa-feedback");summary.setAttribute("role","status");
    if(a.kind==="groups"){
      p("Choose animals to hold out. Each animal has three correlated fields.","pa-small");
      let chosen=Array.isArray(session.testGroups)?session.testGroups.filter(x=>["A","B","C","D"].includes(x)):[];
      const grid=node("div","pa-group-grid");
      function paint(){grid.replaceChildren();for(const name of ["A","B","C","D"]){const held=chosen.includes(name);const b=button(grid,"Animal "+name+" · "+(held?"Test":"Train"),()=>{chosen=held?chosen.filter(x=>x!==name):[...chosen,name];session.testGroups=chosen;session.discovered=false;persist();if(revealed){render(false);}else paint();});b.setAttribute("aria-pressed",String(held));}const r=lib.groupStats(chosen);summary.textContent="Train: "+(r.train.join(", ")||"none")+" · Test: "+(r.test.join(", ")||"none")+(r.valid?". Groups are disjoint.":". Both sets must contain animals.");if(check)check.disabled=!r.valid;}
      panel.append(grid,summary);let check=null;if(!session.discovered)check=next("Explain this split",finish);paint();
    }else{
      const config={contrast:[20,255,255,"Display maximum"],quality:[0,40,20,"Minimum trailing quality"],classifier:[0,100,50,"Probability cutoff (%)"],overlap:[0,4,1,"Horizontal shift (pixels)"]}[a.kind];
      const visual=node("div","pa-lab-visual"),label=node("label","pa-slider-label",config[3]),out=node("output");label.append(out);
      const slider=node("input","pa-slider");slider.type="range";slider.min=config[0];slider.max=config[1];slider.step=1;slider.value=String(Number.isFinite(session.labValue)?session.labValue:config[2]);slider.setAttribute("aria-label",config[3]);
      panel.append(visual,label,slider,summary);
      function paint(){
       const v=Number(slider.value);out.textContent=String(v);visual.replaceChildren();
       if(a.kind==="contrast"){
        const grid=node("div","pa-pixels");grid.style.gridTemplateColumns="repeat(8,1fr)";grid.setAttribute("role","img");grid.setAttribute("aria-label","Display-scaled synthetic intensity image");
        for(const x of lib.pixels.flat()){const n=Math.min(255,Math.round(255*x/v));const cell=node("span");cell.style.background="rgb("+n+","+n+","+n+")";grid.append(cell);}visual.append(grid);
        summary.textContent=lib.pixels.flat().filter(x=>x>=v).length+" / 48 pixels display at maximum brightness. Source values are unchanged.";
       }else if(a.kind==="quality"){
        const r=lib.trimQuality(v),bars=node("div","pa-quality-bars");for(const [i,q] of lib.qualities.entries()){const item=node("div","pa-quality-item");const bar=node("div","pa-quality-bar");bar.style.height=(q*2)+"px";bar.dataset.trimmed=String(i>=r.end);item.append(node("span","",String(q)),bar,node("strong","",lib.bases[i]));bars.append(item);}visual.append(bars);summary.textContent="Retained: "+(r.sequence||"none")+" · Removed "+(lib.bases.length-r.end)+" trailing bases. Internal bases are not removed.";
       }else if(a.kind==="classifier"){
        const r=lib.classifierStats(v/100),grid=node("div","pa-metrics");for(const [name,value] of [["True positive",r.tp],["False positive",r.fp],["True negative",r.tn],["False negative",r.fn]]){const m=node("div","pa-metric");m.append(node("strong","",String(value)),node("span","pa-small",name));grid.append(m);}visual.append(grid);summary.textContent="Sensitivity "+Math.round(r.sensitivity*100)+"% · Specificity "+Math.round(r.specificity*100)+"% (8 synthetic samples).";
       }else{
        const r=lib.overlapStats(v),grid=node("div","pa-pixels pa-overlap");grid.style.gridTemplateColumns="repeat(8,1fr)";grid.setAttribute("role","img");grid.setAttribute("aria-label","Reference mask and shifted prediction");
        for(let i=0;i<40;i++){const cell=node("span");const ref=r.ref.includes(i),pred=r.pred.includes(i);cell.style.background=ref&&pred?"#67e2b2":ref?"#5c88c7":pred?"#d3a26b":"#182630";grid.append(cell);}visual.append(grid,node("p","pa-small","Blue: reference · Amber: prediction · Green: intersection"));summary.textContent="Intersection "+r.intersection+" px · Union "+r.union+" px · IoU "+r.iou.toFixed(2)+".";
       }
      }
      slider.addEventListener("input",()=>{session.labValue=Number(slider.value);persist();paint();});paint();
      if(!session.discovered)next("Explain what changed",finish);
    }
    content.append(panel,node("p","pa-small","Synthetic teaching data; not a validated experimental result."));
    if(session.discovered)revealed=true;
  }else if(a?.kind==="threshold"){
    const lib=window.BioPythonDiscovery;
    const plot=node("div","pa-threshold-grid");
    const makePlot=(label,binary)=>{
      const col=node("div","pa-pixel-col");col.append(node("p","pa-small",label));
      const grid=node("div","pa-pixels");grid.style.gridTemplateColumns="repeat("+lib.pixels[0].length+",1fr)";grid.setAttribute("role","img");grid.setAttribute("aria-label",label+" synthetic 6 by 8 pixel grid");
      const cells=lib.pixels.flat().map(v=>{const cell=node("span");if(!binary)cell.style.background="rgb("+v+","+v+","+v+")";grid.append(cell);return cell;});
      col.append(grid);plot.append(col);return {grid,cells};
    };
    makePlot("Synthetic signal",false);const binary=makePlot("Threshold mask",true);content.append(plot);
    const sliderLabel=node("label","pa-slider-label","Threshold");const output=node("output","","");sliderLabel.append(output);
    const slider=node("input","pa-slider");slider.type="range";slider.min=0;slider.max=255;slider.step=1;slider.value=String(Number.isFinite(session.threshold)?session.threshold:100);slider.setAttribute("aria-label","Intensity threshold");
    const summary=node("p","pa-feedback");summary.setAttribute("role","status");content.append(sliderLabel,slider,summary);
    function paint(){const t=Number(slider.value),stats=lib.maskStats(t);output.textContent=String(t);
      stats.mask.flat().forEach((on,i)=>{binary.cells[i].style.background=on?"#67e2b2":"#070e14";});
      binary.grid.setAttribute("aria-label","Threshold mask: "+stats.area+" foreground pixels, "+stats.regions+" four-connected regions");
      summary.textContent=stats.area+" / 48 foreground pixels · "+stats.regions+" regions (4-neighbor). "+lib.thresholdFeedback(t);
    }
    slider.addEventListener("input",()=>{session.threshold=Number(slider.value);persist();paint();});paint();
    content.append(node("p","pa-small","Illustrative synthetic pixels. No claim about true biological objects."));
    if(session.discovered)revealed=true;
    else next("Explain what changed",finish);
  }else{
    pre(g.worked_example?.code);
    if(!session.discovered){
      const input=node("textarea","pa-prediction");input.rows=2;input.placeholder="Optional: jot down a prediction";input.setAttribute("aria-label","Optional prediction");input.value=session.prediction||"";input.addEventListener("input",()=>{session.prediction=input.value;persist();});content.append(input);
      next("Reveal explanation",finish);
    }else{
      if(session.prediction)reveal.append(node("p","pa-small","Your prediction: "+session.prediction));
      reveal.append(node("p","pa-feedback",g.prediction_answer||g.walkthrough?.[0]||g.why));revealed=true;
    }
  }
  if(revealed){
    reveal.append(node("p","pa-kicker","THE IDEA"));
    const explanation=(g.explain?.[0]||g.why||"").replace(/\*\*/g,"");if(!a)reveal.append(node("p","",explanation));
    if(a?.code)reveal.append(node("pre","",a.code));
    if(session.discoveryDetails){
      if(a&&g.why)reveal.append(node("p","",g.why));
      for(const line of (g.explain||[]).slice(a?0:1))reveal.append(node("p","",line.replace(/\*\*/g,"")));
      if(g.scientific_boundary)reveal.append(node("p","pa-small",g.scientific_boundary));
      button(reveal,"Watch narrated tutorial",showTutorial);
    }else button(reveal,"Explain more",()=>{session.discoveryDetails=true;persist();render(false);});
    content.append(reveal);
    showCheckpoint(content);
    if(((a?.kind==="choice"&&session.choice!==a.correct)||(["order","select","pixels"].includes(a?.kind)&&session.answerCorrect!==true))&&hasCheck(g,"apply")){
      next("Guided practice",()=>startPractice(false));
    }else next("Try it on new data",()=>startPractice(true));
    if(!hasCheck(g,"apply")&&!hasCheck(g,"prove"))footer.querySelector(".pa-primary").textContent="Explore with Python";
  }else if(a?.kind==="choice"){
    const primary=next("Choose an answer",()=>{});primary.disabled=true;
  }
  if(!revealed){if(hasCheck(g,"prove")||hasCheck(g,"apply"))button(actions,"I know this — test me",()=>startPractice(true));button(actions,"Skip for now",()=>selectNext(true));content.append(actions);}
 }
 function render(focus=false){
  if(!active||!session)return;const s=snapshot();if(!s?.goal)return;
  const g=s.goal,step=session.step,explain=g.explain?.length?g.explain:[g.why||g.title];
  content.replaceChildren();footer.replaceChildren();editor=null;activeBuilder=null;
  if(missionPlayer()?.active()){
   const pos=missionPlayer().position();content.className="pa-content pa-work";back.disabled=busy;topics.disabled=busy;studio.disabled=busy;position.textContent=pos.index+" / "+pos.total;progress.max=pos.total;progress.value=pos.finished?pos.total:pos.index;
   missionPlayer().draw({content,footer,node,button,title,p,pre,next,redraw:render,exit:exitMission});
   if(focus){scroll.scrollTop=0;content.querySelector("h1")?.focus({preventScroll:true});}return;
  }
  progress.max=6;
  content.className="pa-content"+(["discover","practice","transfer","topics","result"].includes(step)?" pa-work":"");
  back.disabled=busy||step==="discover"||step==="intro";topics.disabled=busy;studio.disabled=busy;
  position.textContent=(s.goalIndex+1)+" / "+s.goalCount;
  progress.value=step==="discover"&&session.discovered?2:Math.max(1,stages.indexOf(step)+1);
  if(step==="discover"){
   showDiscovery(g,s);
  }else if(step==="paused"){
   title("SAVED · "+modes[pace.mode].label.toUpperCase(),"Resume whenever you want");
   p("Your place is saved.");
   next("Resume",()=>{const target=session.pauseStep||(["discover","practice","transfer","complete"].includes(session.returnStep)?session.returnStep:"discover");pace.done=[];savePace();transition(target,{phase:phaseFor(target,g)});});
   button(content,"Choose another topic",openTopics);
  }else if(step==="intro"){
   title(s.chapterId+" · "+s.chapterTitle,g.title);p(g.why);
   p("Already know this? Demonstrate it directly, without repeating the explanation.","pa-small");
   next("Start learning",()=>transition("discover",{phase:"learn",reset:true}));
   if(hasCheck(g,"prove")||hasCheck(g,"apply"))button(content,"I know this — test me",()=>startPractice(true));
   button(content,"Skip for now",()=>selectNext(true));
  }else if(step==="concept"){
   const i=Math.min(session.chunk||0,explain.length-1);
   title("UNDERSTAND · "+(i+1)+" / "+explain.length,g.title);p(explain[i]);
   if(i===0&&g.worked_example?.code)button(content,"Watch narrated example",showTutorial);
   next(i+1<explain.length?"Continue":"Try a prediction",()=>{if(i+1<explain.length){session.chunk=i+1;persist();render(true);}else transition("discover",{phase:"learn"});});
   button(footer,"Test me",()=>startPractice(true));
  }else if(step==="predict"){
   title("PREDICT","What do you expect?");
   p(g.worked_example?.predict||"What do you expect this example to do?");
   pre(g.worked_example?.code);
   if(g.id==="P01-G01"){
    for(const [label,correct] of [["No output",false],["One line",true],["Three lines",false]]){
     const b=button(content,label,()=>{session.prediction=label;session.predictionCorrect=correct;persist();transition("reveal",{phase:"learn"});});b.className="pa-choice";
    }
   }else{
    const input=node("textarea");input.rows=2;input.placeholder="Think first, then compare your prediction…";input.setAttribute("aria-label","Your prediction");input.value=session.prediction||"";input.addEventListener("input",()=>{session.prediction=input.value;persist();});content.append(input);
    next("Reveal explanation",()=>transition("reveal",{phase:"learn"}));
   }
  }else if(step==="reveal"){
   title("DISCOVER","Compare your prediction");
   if(g.id==="P01-G01"&&session.prediction)feedback(session.predictionCorrect?"Correct — one print statement.":"Not quite — assignments are not printed.",!session.predictionCorrect);
   p(g.prediction_answer||g.walkthrough?.[0]||g.why);pre(g.worked_example?.code);
   if(g.scientific_boundary)p(g.scientific_boundary,"pa-small");
   if(result)resultView();
   button(footer,result?"Run again":"Run example",async()=>execute(false,true));
   next("Try it yourself",()=>startPractice(false));
  }else if(step==="practice"||step==="transfer"){
   const phase=step==="transfer"?"prove":hasCheck(g,"apply")?"apply":"learn";
   const t=g.phases?.[phase]||g.phases?.learn;
   const draft=window.BioPythonStudioBridge?.readCode()??t?.starter_code??"";
   const builder=builderState(g,phase,t,draft);
   const tap=builder?.eligible&&builder.b.mode==="tap";
   title(tap?"GUIDED PYTHON":step==="transfer"?"INDEPENDENT TRANSFER":"YOUR TURN",tap?"Complete the code":step==="transfer"?"Use what you know":g.title);
   p(tap?builder.puzzle.brief:t?.description);
   const inputs=Object.entries(t?.preview_inputs||{});
   if(inputs.length){
    const d=node("details"),summary=node("summary","","Supplied inputs");d.append(summary);
    const inputText=current?.phase===phase&&current.inputs?current.inputs:inputs.map(([name,value])=>name+" = "+JSON.stringify(value)).join("\n");
    d.append(node("pre","",inputText));d.open=inputText.length<500;content.append(d);
    if(inputs.some(([name,value])=>name==="image_path"&&value==="/home/pyodide/witz_published_figure.png")){
     const img=node("img","pa-image");img.src="./assets/witz/fluorescence-single.png";img.alt="Published Witz/Human Protein Atlas fluorescence teaching figure";img.onerror=()=>{img.replaceWith(node("p","pa-small","Source image unavailable. No synthetic substitute."));};content.append(img);p("Published display figure, not calibrated raw fluorescence.","pa-small");
    }
   }
   if(tap){renderBuilder(builder,g,phase);}
   else {
   if(builder?.eligible)button(content,"Build with taps (guided)",()=>{builder.b.mode="tap";invalidateCodeResult();persist();render(true);});
   editor=node("textarea");editor.rows=5;editor.spellcheck=false;editor.autocapitalize="off";editor.setAttribute("autocomplete","off");editor.setAttribute("aria-label","Your Python code");
   editor.value=draft;
   if(session.inlinePassed&&(session.checkedDraft!==editor.value||session.resultPhase!==phase)){session.inlinePassed=false;result=null;persist();}
   editor.disabled=busy;editor.addEventListener("input",()=>{api().writeDraft(editor.value);result=null;session.inlinePassed=false;persist();content.querySelector(".pa-inline-result")?.remove();renderCodeAction();});
   editor.addEventListener("keydown",e=>{if(e.key==="Tab"&&!e.shiftKey){e.preventDefault();editor.setRangeText("    ",editor.selectionStart,editor.selectionEnd,"end");api().writeDraft(editor.value);invalidateCodeResult();renderCodeAction();}});
   content.append(editor);
   const keys=node("div","pa-codekeys");for(const token of ["    ","(",")","[","]","=",":","_"]){const b=button(keys,token==="    "?"Indent":token,()=>{editor.setRangeText(token,editor.selectionStart,editor.selectionEnd,"end");api().writeDraft(editor.value);result=null;session.inlinePassed=false;persist();content.querySelector(".pa-inline-result")?.remove();editor.focus({preventScroll:true});renderCodeAction();});b.addEventListener("pointerdown",e=>e.preventDefault());}content.append(keys);
   }
   support(g,s);
   if(result||session.inlinePassed){const holder=node("div","pa-inline-result");const f=node("p","pa-feedback",result?.message||(session.outcome==="assisted"?"Practiced with help.":"Practice check recorded."));f.setAttribute("role","status");if(result&&!result.ok)f.dataset.error="";holder.append(f);if(result?.output){const detail=node("details");detail.append(node("summary","","Run details"),node("pre","",result.output));holder.append(detail);}for(const src of result?.figures||[]){if(typeof src==="string"&&src.startsWith("data:image/png;base64,")){const img=node("img","pa-image");img.src=src;img.alt="Scientific figure produced by Python";holder.append(img);}}content.append(holder);if(session.inlinePassed)showCheckpoint(holder);}
   if(/^I|^A/.test(s.chapterId))button(content,"Open images in Studio",()=>openStudio(true));
   renderCodeAction();
   button(footer,"Help",()=>{const d=[...content.querySelectorAll("details")].find(x=>x.querySelector("summary")?.textContent==="Help and example");if(d){d.open=true;d.scrollIntoView({block:"nearest"});}});
  }else if(step==="result"){
   title("RESULT",session.outcome==="assisted"?"Practiced with help":session.outcome==="passed"?"Practice checks passed":"Example executed");
   p(session.outcome==="passed"?"Your code passed the supplied changed-input checks. This is practice evidence, not certified mastery.":session.outcome==="assisted"?"Your solution worked with assistance. Revisit this skill on fresh data later.":"You ran the example. This does not yet demonstrate independent mastery.");
   if(result)resultView();
   const prev=session.resultPhase;
   if(prev==="apply"&&hasCheck(g,"prove")){
    next("Try fresh data",()=>transition("transfer",{phase:"prove"}));
    button(footer,"Finish for now",()=>transition("complete"));
   }else next("Continue",()=>transition("complete"));
  }else if(step==="complete"){
   title("SKILL SUMMARY",g.title);
   const records=s.records||{};
   for(const phase of ["apply","prove"]){const r=records[g.id+":"+phase];if(r)p((phase==="apply"?"Practice":"Transfer")+": "+String(r.status).replaceAll("_"," "));}
   if(g.scientific_boundary)p(g.scientific_boundary,"pa-small");
   next("Next skill",()=>selectNext());
   button(content,"Recommended next step",openTopics);
  }else if(step==="chapterEnd"){
   title("CHAPTER COMPLETE","Choose your next step");
   p("Your progress is saved. Choose what to learn next.");
   next("Find my next skill",()=>openTopics());
  }else if(step==="topics"){
   const rec=recommendation();
   const resume=()=>{pathPanel="main";const target=session.returnStep||"discover";transition(target,{phase:phaseFor(target,g)});};
   if(pathPanel==="main"){
    title("YOUR LEARNING PATH","What next?");
    if(rec){
     const card=node("div","pa-nav-recommend");card.append(node("span","pa-kicker",rec.reason.toUpperCase()),node("strong","",rec.title),node("span","pa-small",rec.type==="mission"?"5 connected interactions":"One small skill"));content.append(card);
     next(rec.type==="mission"?"Open mission":"Start skill",()=>openRecommendation(rec));
    }else{
     p("You've practiced the selected path. Try a mission or another focus.","pa-small");next("Resume lesson",resume);
    }
    const shortcuts=node("div","pa-nav-shortcuts");
    button(shortcuts,"Resume current lesson",resume);
    button(shortcuts,"Change focus · "+navigator().tracks[focusTrack].label,()=>{pathPanel="focus";render(true);});
    button(shortcuts,"Browse missions",()=>{pathPanel="missions";render(true);});
    button(shortcuts,"All chapters",()=>{pathPanel="chapters";render(true);});
    button(shortcuts,"Pace · "+modes[pace.mode].label,()=>{pathPanel="pace";render(true);});
    content.append(shortcuts);
    const why=node("details");why.append(node("summary","","How suggestions work"),node("p","pa-small","Based on your selected focus, completed missions and recorded Python practice. No inferred mastery. Image AI is the initial focus; change it anytime."));content.append(why);
   }else if(pathPanel==="focus"){
    title("LEARNING FOCUS","What interests you?");
    const choices=node("div","pa-mode-options");for(const [id,t] of Object.entries(navigator().tracks)){const b=button(choices,t.label,()=>setTrack(id));b.setAttribute("aria-pressed",String(id===focusTrack));}content.append(choices);p("Change anytime. Existing progress stays.","pa-small");next("Back",()=>{pathPanel="main";render(true);});
   }else if(pathPanel==="pace"){
    title("LEARNING PACE","Choose your pace");
    const choices=node("div","pa-mode-options");for(const [id,m] of Object.entries(modes)){const b=button(choices,m.label+" · "+m.description,()=>{pace={mode:id,done:[]};savePace();pathPanel="main";render(true);});b.setAttribute("aria-pressed",String(pace.mode===id));}content.append(choices);next("Back",()=>{pathPanel="main";render(true);});
   }else if(pathPanel==="missions"){
    title("RESEARCH MISSIONS","Pick a mission");
    const list=node("div","pa-mission-list");for(const m of window.BioPythonMissions?.missions||[]){const b=button(list,"",()=>startMission(m.id));b.className="pa-mission-card";b.append(node("strong","",m.title),node("span","pa-small",missionPlayer().status(m.id)+" · 5 steps"));}content.append(list);
    next("Back",()=>{pathPanel="main";render(true);});
   }else if(pathPanel==="chapters"){
    title("FULL CURRICULUM","Choose a chapter");
    const chapterSelect=node("select");chapterSelect.setAttribute("aria-label","Chapter");
    for(const c of api().chapters()){const option=node("option","",c.id+" · "+c.title);option.value=c.id;chapterSelect.append(option);}chapterSelect.value=s.chapterId;content.append(chapterSelect);
    const goalSelect=node("select");goalSelect.setAttribute("aria-label","Skill");
    for(const [i,g2] of s.goals.entries()){const status=s.records[g2.id+":prove"]?.status||s.records[g2.id+":apply"]?.status;const o=node("option","",(i+1)+". "+g2.title+(status?" · "+status.replaceAll("_"," "):""));o.value=String(i);goalSelect.append(o);}goalSelect.value=String(s.goalIndex);content.append(goalSelect);
    chapterSelect.onchange=()=>{goalSelect.hidden=chapterSelect.value!==s.chapterId;};
    next("Open",async()=>{const chosenChapter=chapterSelect.value,chosenGoal=Number(goalSelect.value);session.step=session.returnStep||"discover";persist();pathPanel="main";if(chosenChapter!==s.chapterId){busy=true;render();try{await api().selectChapter(chosenChapter);}finally{busy=false;if(snapshot()?.chapterId===chosenChapter&&session.step==="topics"){session.step=session.returnStep||"discover";persist();}render(true);}}else if(chosenGoal!==s.goalIndex){api().selectGoal(chosenGoal);if(session.step==="topics")transition(session.returnStep||"discover",{phase:phaseFor(session.returnStep||"discover",snapshot().goal)});}else transition(session.step,{phase:phaseFor(session.step,g)});});
    button(content,"Back to path",()=>{pathPanel="main";render(true);});
   }
  }
  if(focus){scroll.scrollTop=0;content.querySelector("h1")?.focus({preventScroll:true});}
 }
 async function execute(check,example){
  if(busy)return;const snap=snapshot(),keyAtStart=goalKey;
  const priorDraft=example?window.BioPythonStudioBridge?.readCode():null;
  if(example){api().writeDraft(snap.goal.worked_example?.code||snap.goal.phases.learn.starter_code);}
  else if(activeBuilder){const {puzzle,b,lib}=activeBuilder;const generated=lib.assemble(puzzle,b.answers);if(generated===null)return;api().markHelp();api().writeDraft(generated);b.lastCode=generated;persist();}
  else if(editor){api().writeDraft(editor.value);}
  busy=true;result=null;render();
  let outcome=null,advice="";
  const listener=e=>{outcome=e.detail.outcome;advice=e.detail.advice||"";};
  document.addEventListener("bps:arcade-check",listener);
  try{
   if(check)await api().check();else await api().run();
   const s=snapshot();
   if(goalKey!==keyAtStart)return;
   const passed=check?["passed","assisted"].includes(outcome):!s.outputFailed&&!/Write Python below/.test(s.output||"");
   result={ok:passed,message:check?(passed?(outcome==="assisted"?"Guided solution passed the Python checks.":"Code passed the changed-input practice checks."):advice||"Python could not pass the checks. Inspect the result and retry."):(passed?"Real Python execution completed.":"Python could not complete the run."),output:s.output,figures:s.figures};
   if(passed&&!example){session.resultPhase=snap.phase;session.outcome=check?outcome:"explored";session.inlinePassed=true;session.checkedDraft=window.BioPythonStudioBridge?.readCode()??"";recordActivity(snap.phase);persist();}
  }catch(e){result={ok:false,message:"Python could not complete the run: "+String(e.message||e)};}
  finally{document.removeEventListener("bps:arcade-check",listener);if(example&&typeof priorDraft==="string"&&goalKey===keyAtStart)api().writeDraft(priorDraft);busy=false;render(false);requestAnimationFrame(()=>content.querySelector(".pa-inline-result")?.scrollIntoView({block:"nearest"}));}
 }
 function openTopics(){if(busy)return;if(missionPlayer()?.active())missionPlayer().leave();pathPanel="main";if(session.step!=="topics"){session.returnStep=session.step;session.step="topics";persist();}render(true);}
 function openStudio(explore=false){if(busy)return;const sel=$("exercise-skin");sel.value="studio";sel.dispatchEvent(new Event("change"));if(explore)$("view-explore").click();}
 topics.onclick=openTopics;studio.onclick=()=>openStudio();
 back.onclick=()=>{if(busy)return;if(missionPlayer()?.active()){if(missionPlayer().back())render(true);else exitMission();return;}const step=session.step,g=snapshot().goal;if(step==="topics"&&pathPanel!=="main"){pathPanel="main";render(true);return;}if(step==="topics"||step==="paused"){const target=step==="paused"?(session.pauseStep||"discover"):(session.returnStep||"discover");transition(target,{phase:phaseFor(target,g)});return;}if(step==="concept"&&session.chunk>0){session.chunk--;persist();render(true);return;}const previous={concept:"discover",predict:"discover",reveal:"discover",practice:"discover",transfer:"discover",result:"complete",complete:"discover",chapterEnd:"complete"};const target=previous[step]||"discover";transition(target,{phase:phaseFor(target,g)});};
 function resize(){const v=window.visualViewport;root.style.setProperty("--pa-height",(v?.height||window.innerHeight)+"px");root.style.setProperty("--pa-top",(v?.offsetTop||0)+"px");}
 window.visualViewport?.addEventListener("resize",resize);window.visualViewport?.addEventListener("scroll",resize);window.addEventListener("resize",resize);resize();
 window.BioPythonProgressive={update(detail,show){
  const wasActive=active;active=Boolean(show);root.hidden=!active;document.body.classList.toggle("progressive-active",active);
  if(!active||!detail)return;current=detail;
  const s=snapshot();if(!s?.goal)return;
  const newKey=s.chapterId+":"+s.goal.id;const changed=newKey!==goalKey;
  if(changed){goalKey=newKey;session=saved[goalKey]||{step:"discover",chunk:0};if(![...stages,...legacyStages].includes(session.step))session={step:"discover",chunk:0};if(["intro","predict","reveal"].includes(session.step)){session.step="discover";persist();}result=null;}
  if(inTransition)return;
  if(changed||!wasActive){
   const desired=phaseFor(session.step,s.goal);
   if(desired&&s.phase!==desired){inTransition=true;try{api().selectPhase(desired);}finally{inTransition=false;}}
   render(true);
  }
 }};
})();

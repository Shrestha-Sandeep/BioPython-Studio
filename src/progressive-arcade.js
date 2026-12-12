/* Progressive Arcade: the existing curriculum and Python adapter are authoritative. */
"use strict";
(() => {
 const $=id=>document.getElementById(id);
 const api=()=>window.BioPythonArcadeCourse;
 const key="biopython.progressive-arcade.v1";
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(key)||"{}")||{};}catch{}
 let active=false, current=null, session=null, goalKey="", inTransition=false, busy=false, result=null, editor=null;
 const stages=["intro","concept","predict","reveal","practice","transfer","result","complete"];
 const root=document.createElement("main");root.id="progressive-arcade";root.hidden=true;root.setAttribute("aria-label","BioPython Arcade");
 const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
 const header=node("header","pa-header"),head=node("div","pa-headline"),back=node("button","","←"),brand=node("div","pa-brand","BIOPYTHON / ARCADE"),position=node("span","pa-small"),topics=node("button","","Topics"),studio=node("button","","Studio");
 back.setAttribute("aria-label","Previous step");head.append(back,brand,position,topics,studio);
 const progress=node("progress");progress.max=8;progress.setAttribute("aria-label","Interaction progress");header.append(head,progress);
 const scroll=node("section","pa-scroll"),content=node("div","pa-content"),footer=node("footer","pa-footer");scroll.append(content);root.append(header,scroll,footer);document.body.append(root);
 const snapshot=()=>api()?.snapshot();
 function persist(){if(!goalKey||!session)return;saved[goalKey]=session;try{localStorage.setItem(key,JSON.stringify(saved));}catch{}}
 function button(parent,label,fn,primary=false){const b=node("button",primary?"pa-primary":"",label);b.type="button";b.disabled=busy;b.addEventListener("click",fn);parent.append(b);return b;}
 function p(text,cls=""){if(text)content.append(node("p",cls,String(text).replace(/\*\*/g,"")));}
 function pre(text){if(text)content.append(node("pre","",text));}
 function title(kicker,text){p(kicker,"pa-kicker");const h=node("h1","",text);h.tabIndex=-1;content.append(h);}
 function next(label,fn){return button(footer,label,fn,true);}
 function transition(stage,{phase,reset=false}={}){
  if(busy)return;result=null;session.step=stage;if(reset)session.chunk=0;persist();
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
  button(controls,"Explain concept",()=>{api().markHelp();transition("concept",{phase:"learn",reset:true});});
  d.append(controls);content.append(d);
 }
 function selectNext(skip=false){
  if(busy)return;const s=snapshot();if(skip)api().skip();
  if(s.goalIndex+1<s.goalCount){api().selectGoal(s.goalIndex+1);}
  else {session.step="chapterEnd";persist();render(true);}
 }
 function resultView(){
  if(!result)return;
  feedback(result.message,!result.ok);
  if(result.output){const details=node("details");details.append(node("summary","","Run details"),node("pre","",result.output));content.append(details);}
  for(const src of result.figures||[]){if(typeof src==="string"&&src.startsWith("data:image/png;base64,")){const img=node("img","pa-image");img.src=src;img.alt="Scientific figure produced by Python";content.append(img);}}
 }
 function render(focus=false){
  if(!active||!session)return;const s=snapshot();if(!s?.goal)return;
  const g=s.goal,step=session.step,explain=g.explain?.length?g.explain:[g.why||g.title];
  content.replaceChildren();footer.replaceChildren();editor=null;
  content.className="pa-content"+(["practice","transfer","topics","result"].includes(step)?" pa-work":"");
  back.disabled=busy||step==="intro";topics.disabled=busy;studio.disabled=busy;
  position.textContent=(s.goalIndex+1)+" / "+s.goalCount;
  progress.value=Math.max(1,stages.indexOf(step)+1);
  if(step==="intro"){
   title(s.chapterId+" · "+s.chapterTitle,g.title);p(g.why);
   p("Already know this? Demonstrate it directly, without repeating the explanation.","pa-small");
   next("Start learning",()=>transition("concept",{phase:"learn",reset:true}));
   if(hasCheck(g,"prove")||hasCheck(g,"apply"))button(content,"I know this — test me",()=>startPractice(true));
   button(content,"Skip for now",()=>selectNext(true));
  }else if(step==="concept"){
   const i=Math.min(session.chunk||0,explain.length-1);
   title("UNDERSTAND · "+(i+1)+" / "+explain.length,g.title);p(explain[i]);
   if(i===0&&g.worked_example?.code)button(content,"Watch narrated example",showTutorial);
   next(i+1<explain.length?"Continue":"Try a prediction",()=>{if(i+1<explain.length){session.chunk=i+1;persist();render(true);}else transition("predict",{phase:"learn"});});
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
   title(step==="transfer"?"INDEPENDENT TRANSFER":"YOUR TURN",step==="transfer"?"Use what you know":g.title);
   p(t?.description);
   const inputs=Object.entries(t?.preview_inputs||{});
   if(inputs.length){
    const d=node("details"),summary=node("summary","","Supplied inputs");d.append(summary);
    const inputText=inputs.map(([name,value])=>name+" = "+JSON.stringify(value)).join("\n");
    d.append(node("pre","",inputText));d.open=inputText.length<500;content.append(d);
    if(inputs.some(([name,value])=>name==="image_path"&&value==="/home/pyodide/witz_published_figure.png")){
     const img=node("img","pa-image");img.src="./assets/witz/fluorescence-single.png";img.alt="Published Witz/Human Protein Atlas fluorescence teaching figure";img.onerror=()=>{img.replaceWith(node("p","pa-small","Source image unavailable. No synthetic substitute."));};content.append(img);p("Published display figure, not calibrated raw fluorescence.","pa-small");
    }
   }
   editor=node("textarea");editor.rows=5;editor.spellcheck=false;editor.autocapitalize="off";editor.setAttribute("autocomplete","off");editor.setAttribute("aria-label","Your Python code");
   editor.value=window.BioPythonStudioBridge?.readCode()||t?.starter_code||"";
   editor.disabled=busy;editor.addEventListener("input",()=>{api().writeDraft(editor.value);result=null;});
   editor.addEventListener("keydown",e=>{if(e.key==="Tab"&&!e.shiftKey){e.preventDefault();editor.setRangeText("    ",editor.selectionStart,editor.selectionEnd,"end");api().writeDraft(editor.value);}});
   content.append(editor);support(g,s);
   if(result)resultView();
   if(s.stage==="Microscopy"||/^I|^A/.test(s.chapterId))button(content,"Open images in Studio",()=>openStudio(true));
   next(busy?"Running Python…":hasCheck(g,phase)?"Run & check":"Run Python",()=>execute(hasCheck(g,phase),false));
   button(footer,"Help",()=>{const d=content.querySelector("details:last-of-type");if(d){d.open=true;d.scrollIntoView({block:"nearest"});}});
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
   button(content,"Review this skill",()=>startPractice(true));
  }else if(step==="chapterEnd"){
   title("CHAPTER COMPLETE","Choose your next step");
   p("You reached the end of the chapter. Review skipped or assisted skills, or choose another chapter. This is not a mastery certificate.");
   next("Choose next chapter",()=>openTopics());
   button(content,"Review a skill",()=>openTopics());
  }else if(step==="topics"){
   title("YOUR LEARNING PATH","Choose a topic");
   const chapterSelect=node("select");chapterSelect.setAttribute("aria-label","Chapter");
   for(const c of api().chapters()){const option=node("option","",c.id+" · "+c.title);option.value=c.id;chapterSelect.append(option);}chapterSelect.value=s.chapterId;content.append(chapterSelect);
   const goalSelect=node("select");goalSelect.setAttribute("aria-label","Skill");
   for(const [i,g2] of s.goals.entries()){const status=s.records[g2.id+":prove"]?.status||s.records[g2.id+":apply"]?.status;const o=node("option","",(i+1)+". "+g2.title+(status?" · "+status.replaceAll("_"," "):""));o.value=String(i);goalSelect.append(o);}goalSelect.value=String(s.goalIndex);content.append(goalSelect);
   chapterSelect.onchange=()=>{goalSelect.hidden=chapterSelect.value!==s.chapterId;};
   next("Open",async()=>{if(chapterSelect.value!==s.chapterId){busy=true;render();try{await api().selectChapter(chapterSelect.value);}finally{busy=false;session.step=session.step==="topics"?"intro":session.step;persist();render(true);}}else{session.step="intro";persist();api().selectGoal(Number(goalSelect.value));render(true);}});
   if(current?.reviewIndex>=0)button(content,"Review a skipped or assisted skill",()=>{session.step="intro";persist();api().selectGoal(current.reviewIndex);startPractice(true);});
  }
  if(focus){scroll.scrollTop=0;content.querySelector("h1")?.focus({preventScroll:true});}
 }
 async function execute(check,example){
  if(busy)return;const snap=snapshot(),keyAtStart=goalKey;
  if(example){api().writeDraft(snap.goal.worked_example?.code||snap.goal.phases.learn.starter_code);}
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
   result={ok:passed,message:check?(passed?"Code passed the changed-input practice checks.":advice||"Python could not pass the checks. Inspect the result and retry."):(passed?"Real Python execution completed.":"Python could not complete the run."),output:s.output,figures:s.figures};
   if(passed&&!example){session.resultPhase=snap.phase;session.outcome=check?outcome:"explored";session.step="result";persist();}
  }catch(e){result={ok:false,message:"Python could not complete the run: "+String(e.message||e)};}
  finally{document.removeEventListener("bps:arcade-check",listener);busy=false;render(true);}
 }
 function openTopics(){if(busy)return;session.returnStep=session.step;session.step="topics";persist();render(true);}
 function openStudio(explore=false){if(busy)return;const sel=$("exercise-skin");sel.value="studio";sel.dispatchEvent(new Event("change"));if(explore)$("view-explore").click();}
 topics.onclick=openTopics;studio.onclick=()=>openStudio();
 back.onclick=()=>{if(busy)return;const step=session.step;if(step==="topics"){transition(session.returnStep||"intro");return;}if(step==="concept"&&session.chunk>0){session.chunk--;persist();render(true);return;}const previous={concept:"intro",predict:"concept",reveal:"predict",practice:"reveal",transfer:"intro",result:"complete",complete:"intro",chapterEnd:"complete"};const target=previous[step]||"intro";transition(target,{phase:["concept","predict","reveal","intro"].includes(target)?"learn":undefined});};
 function resize(){const v=window.visualViewport;root.style.setProperty("--pa-height",(v?.height||window.innerHeight)+"px");root.style.setProperty("--pa-top",(v?.offsetTop||0)+"px");}
 window.visualViewport?.addEventListener("resize",resize);window.visualViewport?.addEventListener("scroll",resize);window.addEventListener("resize",resize);resize();
 window.BioPythonProgressive={update(detail,show){
  const wasActive=active;active=Boolean(show);root.hidden=!active;document.body.classList.toggle("progressive-active",active);
  if(!active||!detail)return;current=detail;
  const s=snapshot();if(!s?.goal)return;
  const newKey=s.chapterId+":"+s.goal.id;const changed=newKey!==goalKey;
  if(changed){goalKey=newKey;session=saved[goalKey]||{step:"intro",chunk:0};if(![...stages,"topics","chapterEnd"].includes(session.step))session={step:"intro",chunk:0};result=null;}
  if(inTransition)return;
  if(changed||!wasActive){
   const desired=session.step==="transfer"?"prove":session.step==="practice"?(hasCheck(s.goal,"apply")?"apply":"learn"):["intro","concept","predict","reveal"].includes(session.step)?"learn":null;
   if(desired&&s.phase!==desired){inTransition=true;try{api().selectPhase(desired);}finally{inTransition=false;}}
   render(true);
  }
 }};
})();

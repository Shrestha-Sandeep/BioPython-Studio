/* Reusable P01–P06 bridge; preserves frozen shell and per-chapter progress. */
"use strict";
(() => {
const el=id=>document.getElementById(id);
const P_IDS=["P01","P02","P03","P04","P05","P06"];
const I_IDS=["I01","I02","I03","I04","I05","I06","I07","I08","I09","I10","I11","I12","I13"];
const N_IDS=["N01","N02","N03","N04"];
const L_IDS=["L01","L02","L03"];
// Unified 33-chapter course: A04 is conditional, not a missing mandatory module.
const A_IDS=["A00","A01","A02","A03","A05","A06","A07"];
const advancedLab=new URLSearchParams(window.location.search).get("lab")==="advanced";
const IDS=[...P_IDS,...I_IDS,...N_IDS,...L_IDS,...A_IDS];
const GOAL_COUNTS={P01:7,P02:4,P03:7,P04:6,P05:6,P06:6,I01:8,I02:6,I03:10,I04:6,I05:6,I06:7,I07:7,I08:8,I09:6,I10:6,I11:7,I12:9,I13:5,N01:4,N02:4,N03:4,N04:5,L01:4,L02:4,L03:4,A00:5,A01:4,A02:5,A03:5,A05:6,A06:6,A07:7};
const KEYS=Object.fromEntries(IDS.map(id=>[id,"biopython."+id.toLowerCase()+".v1"]));
const SELECT_KEY=advancedLab?"biopython.advanced-selected.v1":"biopython.course-selected.v1";
const chapterTitles = {
  "A00": "Local scientific Python bridge",
  "A01": "Native-image source audit",
  "A02": "Candidate segmentation and sensitivity",
  "A03": "Annotated validation and independent transfer",
  "A05": "Biological replication, statistics and uncertainty",
  "A06": "Reproducible batch-image software",
  "A07": "Independent annotated microscopy research capstone",
  "I01": "Open a real microscopy image",
  "I02": "Crop and inspect image planes",
  "I03": "Calculate useful pixel measurements",
  "I04": "Display an interpretable microscopy image",
  "I05": "Separate image foreground from background",
  "I06": "Clean a mask and label candidate nuclei",
  "I07": "Clean a scientific measurements table",
  "I08": "Merge measurements and make a report",
  "I09": "Measure nuclear features and protein signal",
  "I10": "Validate tracking and segmentation",
  "I11": "Respect biological replicates and batches",
  "I12": "Report uncertainty without misleading plots",
  "I13": "Build the complete image-analysis pipeline",
  "L01": "Frame a biologically defensible prediction",
  "L02": "Build interpretable ML baselines",
  "L03": "Evaluate genuinely unseen biological data",
  "N01": "Validate and transform DNA sequences",
  "N02": "Read real FASTA and FASTQ records",
  "N03": "Inspect read quality, trim and align",
  "N04": "Summarize coverage and count features",
  "P01": "Run your first scientific program",
  "P02": "Create trustworthy sample labels",
  "P03": "Filter recorded microscope fields",
  "P04": "Organize experimental metadata",
  "P05": "Make a reusable analysis function",
  "P06": "Save and reproduce a real script"
};
const chapters={},states={};
const loadingChapters = new Map();
const fresh=()=>({goal:0,phase:"learn",drafts:{},briefIntroduced:{},hints:{},progress:{},reflections:{},capstoneFirstPassAt:null});
function loadState(id){
 const next=fresh();
 try{
  const old=JSON.parse(localStorage.getItem(KEYS[id])||"null");
  if(old&&typeof old==="object"){
   if(old.drafts&&typeof old.drafts==="object")next.drafts=old.drafts;
    if(old.briefIntroduced&&typeof old.briefIntroduced==="object")next.briefIntroduced=old.briefIntroduced;
   if(old.hints&&typeof old.hints==="object")next.hints=old.hints;
   if(old.progress&&typeof old.progress==="object")next.progress=old.progress;
   if(old.reflections&&typeof old.reflections==="object")next.reflections=old.reflections;
   if(Number.isFinite(old.capstoneFirstPassAt)&&old.capstoneFirstPassAt>0)next.capstoneFirstPassAt=old.capstoneFirstPassAt;
   if(Number.isInteger(old.goal))next.goal=old.goal;
   if(["learn","apply","prove"].includes(old.phase))next.phase=old.phase;
  }
 }catch{}
 return next;
}
let activeId=advancedLab?"A00":"P01",chapter=null,state=fresh(),worker=null,pending=null,busy=false,seq=0;
try{const selected=localStorage.getItem(SELECT_KEY);if(KEYS[selected])activeId=selected;}catch{}
const selectedStage=()=>document.querySelector('[data-stage][aria-current="page"]')?.dataset.stage||"Python";
const stageOf=id=>P_IDS.includes(id)?"Python":I_IDS.includes(id)?"Microscopy":A_IDS.includes(id)?(advancedLab?"Microscopy":"Advanced"):N_IDS.includes(id)?"NGS":"ML";
const isImaging=id=>I_IDS.includes(id)||A_IDS.includes(id);
const stageIds=()=>({Python:P_IDS,Microscopy:advancedLab?[...I_IDS,...A_IDS]:I_IDS,NGS:N_IDS,ML:L_IDS,Advanced:A_IDS})[selectedStage()]||P_IDS;
let lastP="P01",lastI=advancedLab?"A00":"I01",lastN="N01",lastL="L01",lastA="A00";
// Restore the last advanced chapter selected on the previous ?lab=advanced route.
try{const oldAdvanced=localStorage.getItem("biopython.advanced-selected.v1");
 if(A_IDS.includes(oldAdvanced))lastA=oldAdvanced;
}catch{}
function rememberLast(id){
 if(P_IDS.includes(id))lastP=id;
 else if(A_IDS.includes(id)){if(advancedLab)lastI=id;else lastA=id;}
 else if(I_IDS.includes(id))lastI=id;
 else if(N_IDS.includes(id))lastN=id;
 else lastL=id;
}
const bridge=()=>window.BioPythonStudioBridge;
const goals=()=>chapter?[...chapter.goals,chapter.capstone,chapter.review].filter(Boolean):[];
const goal=()=>goals()[state.goal];
const task=()=>goal()?.phases[state.phase];
const key=()=>String(goal()?.id)+":"+state.phase;
const active=()=>!!chapter && stageOf(activeId)===selectedStage();
const newerChapter=()=>["P04","P05","P06"].includes(activeId)||!P_IDS.includes(activeId);
function preferEditorWhenCoding(){if(newerChapter())bridge()?.expandLesson?.(state.phase==="learn");}
// Task comments are not an attempt. Keep actual Python separate from the prompt.
const hasExecutableCode=code=>String(code||"").split(/\r?\n/).some(line=>{
 const value=line.trim();
 return value.length>0&&!value.startsWith("#");
});
function save(){
 try{
  localStorage.setItem(KEYS[activeId],JSON.stringify({schema_version:1,content_version:chapter?.version,goal:state.goal,phase:state.phase,drafts:state.drafts,briefIntroduced:state.briefIntroduced,hints:state.hints,progress:state.progress,reflections:state.reflections,capstoneFirstPassAt:state.capstoneFirstPassAt}));
  localStorage.setItem(SELECT_KEY,activeId);
  if(A_IDS.includes(activeId))localStorage.setItem("biopython.advanced-selected.v1",activeId);
  el("save-status").textContent="Saved locally";
 }catch{el("save-status").textContent="Saving blocked";}
}
window.BioPythonP01={
 ownsEditor:()=>active(),
 onEditorChange:code=>{
  if(!active())return;
  state.drafts[key()]=code;save();
  document.dispatchEvent(new Event("bps:course-code-change"));
 }
};
function remember(){if(active())state.drafts[key()]=bridge()?.readCode()??"";save();}
function status(message){
 const target=document.querySelector(".runtime-state");if(!target)return;
 const dot=document.createElement("span");dot.className="status-dot";dot.setAttribute("aria-hidden","true");
 target.replaceChildren(dot,document.createTextNode(" "+message));
}
let lastOutput = "", lastOutputFailed = false, lastFigures=[];
function restoreOutput(){
 const placeholder=el("output-placeholder");
 if(!placeholder)return;
 placeholder.textContent=lastOutput;
  for(const data of lastFigures){
    if(typeof data!=="string"||!data.startsWith("data:image/png;base64,"))continue;
    const frame=document.createElement("figure");frame.className="p01-result-figure";
    const img=document.createElement("img");img.src=data;
    img.alt="Scientific figure rendered with real Matplotlib";frame.append(img);placeholder.append(frame);
  }
 placeholder.classList.add("p01-console-result");
 if(lastOutputFailed)placeholder.setAttribute("data-error","true");
 else placeholder.removeAttribute("data-error");
}
function output(message,failed=false,figures=[]){
 lastFigures=Array.isArray(figures)?figures.slice(0,2):[];
 lastOutput=message||"(No printed output.)";lastOutputFailed=failed;
 el("result-output").click(); // Keep the output-placeholder element required by the frozen UI.
 restoreOutput();
}
function progress(value){
 const k=key(),previous=state.progress[k]||{attempts:0,hints_used:false};
 state.progress[k]={attempts:previous.attempts+1,best_pass:previous.best_pass || (value.endsWith("passed")?value:null),hints_used:previous.hints_used||!!state.hints[k],status:value,last_attempt:new Date().toISOString(),note:"Public practice checks are not independent/retained mastery evidence."};save();
}
function showHints(){
 const hints=goal()?.hints[state.phase]||[],shown=state.hints[key()]||0;
 el("p01-hint").hidden=!hints.length;
 el("p01-hint").disabled=shown>=hints.length;
 el("p01-hint").textContent=shown?"Next hint":"Hint";
 el("p01-hint-text").hidden=!shown;
 el("p01-hint-text").textContent=shown?hints[shown-1]:"";
}
function render(){
 if(!active())return;
 const g=goal(),t=task();
 el("lesson-summary").textContent=g.title;
 el("phase-title").textContent=t.title;
 el("phase-description").textContent=t.description;
 el("phase-caption").textContent=state.phase.toUpperCase();
 el("p01-predict").textContent=state.phase==="learn"?g.worked_example.predict:"";
 el("p01-predict").hidden=state.phase!=="learn";
 el("p01-context").textContent=g.why+" Scientific boundary: "+g.scientific_boundary;
 el("bps-chapter-link").href="./content/chapters/"+activeId+"_COMPLETE.md";
 el("bps-chapter-link").textContent="Read more";
 el("p01-goal-select").value=String(state.goal);
 el("bps-chapter-select").value=activeId;
 el("p01-goal-label").textContent="Task";
 el("p01-check").hidden=state.phase==="learn"||!(t.public_checks?.length);
 el("p01-check").disabled=busy;
 el("run-button").disabled=busy;
 el("run-button").title="Run actual Python (requires internet for first Pyodide load)";
 showHints();
 const extra=el("p01-detail-root");
 window.BioPythonStudioTeaching?.renderInto(extra,{
   goal:g,phase:state.phase,
   reflection:state.reflections[g.id]||"",
   firstCapstonePass:state.capstoneFirstPassAt,
   onReflection:value=>{state.reflections[g.id]=value;save();}
 });
 el("p01-export").hidden=!(g.id.endsWith("-CAPSTONE")||g.id.endsWith("-REVIEW"))||state.phase==="learn";
 const evidence=state.progress[g.id+":prove"];
 el("p01-evidence").textContent=evidence?
   (evidence.status==="delayed_practice_passed"?"Delayed practice completed (not certified)":
   evidence.status==="practice_passed"?"Prove practice checks passed":"Last attempt: "+evidence.status):
   "One goal at a time · no automatic mastery";
 const hasDraft=Object.prototype.hasOwnProperty.call(state.drafts,key());
  if(!hasDraft)state.briefIntroduced[key()]=true;
  let value=hasDraft?state.drafts[key()]:t.starter_code;
  if(hasDraft&&!state.briefIntroduced[key()]){
    // One-time, non-destructive migration for code saved before editor briefs.
    state.briefIntroduced[key()]=true;
    const marker="# "+g.id+" | "+state.phase.toUpperCase()+" |";
    if(typeof value==="string"&&!value.startsWith(marker)){
      const brief=t.starter_code.split("\n\n")[0];
      value=brief+"\n\n"+value;
      state.drafts[key()]=value;
    }
  }
  bridge()?.writeCode?.(value);
 el("crumb").textContent=({Python:"Python foundations",Microscopy:"Microscopy",NGS:"Sequence analysis",ML:"Machine learning",Advanced:"Advanced research"})[stageOf(activeId)]+" · "+activeId;
 el("page-title").textContent=g.title;
 el("page-subtitle").textContent="";
 save();
 const practice=["apply","prove"].find(phase=>g.phases[phase]?.public_checks?.length);
 const reviewIndex=goals().findIndex((item,index)=>index!==state.goal && ["apply","prove"].some(phase=>{
  const record=state.progress[item.id+":"+phase];
  return record && ["skipped","guided","needs_review"].includes(record.status);
 }));
 document.dispatchEvent(new CustomEvent("bps:lesson-change",{detail:{
  title:g.title,phase:state.phase,goalIndex:state.goal,goalCount:goals().length,chapterId:activeId,stage:stageOf(activeId),
  labelTarget:g.id==="P01-G01" && state.phase==="apply" ? t.preview_inputs.specimen + ": " + t.preview_inputs.fields + " fields" : "",
  editorBrief:t.starter_code.match(/^# [^\n]+ \| [^\n]+\n(?:# (?:TASK|INPUTS):[^\n]*\n)*\n?/)?.[0] || "",
  goalId:g.id,practice,edited:hasDraft && state.drafts[key()]!==t.starter_code,checkable:!!t.public_checks?.length,description:t.description,
  transfer:state.phase!=="prove" && !!g.phases.prove?.public_checks?.length,
  inputs:Object.entries(t.preview_inputs||{}).map(([name,value])=>name+" = "+pyLiteral(value)).join("\n"),
  nudge:g.hints?.[state.phase]?.[0] || g.why,
  example:g.worked_example?.code || "",reviewIndex
 }}));
}
window.BioPythonArcadeCourse={
 snapshot(){return chapter?{chapterId:activeId,chapterTitle:chapter.title,goal:goal(),goalIndex:state.goal,goalCount:goals().length,phase:state.phase,records:state.progress,goals:goals().map(g=>({id:g.id,title:g.title})),hints:state.hints,output:lastOutput,figures:lastFigures,outputFailed:lastOutputFailed}:null;},
 chapters:()=>IDS.map(id=>({id,title:chapterTitles[id],stage:stageOf(id)})),
 selectPhase(name){if(!busy){bridge()?.selectPhase?.(name);choosePhase(name);}},
 selectGoal(n){if(!busy)chooseGoal(n);},
 async selectChapter(id){if(busy||!KEYS[id])return;remember();bridge()?.selectStage?.(stageOf(id));await switchChapter(id);},
 writeDraft(code){if(!busy&&active()){bridge()?.writeCode?.(code);state.drafts[key()]=code;save();}},
 run,check,
 markHelp(){
  if(!active() || state.phase==="learn")return;
  state.hints[key()]=Math.max(1,state.hints[key()]||0);
  save();
 },
 skip(){
  if(!active() || busy)return;
  const phase=["apply","prove"].find(name=>goal().phases[name]?.public_checks?.length) || state.phase;
  const id=goal().id+":"+phase;
  if(!state.progress[id]){state.progress[id]={attempts:0,status:"skipped"};save();}
 },
 isBusy:()=>busy
};
function publishArcadeCheck(outcome, advice=""){
 document.dispatchEvent(new CustomEvent("bps:arcade-check",{detail:{outcome,advice}}));
}
function chooseGoal(n){
 if(!chapter||n<0||n>=goals().length)return;
 remember();state.goal=n;state.phase="learn";bridge()?.selectPhase?.("learn");preferEditorWhenCoding();render();
}
function choosePhase(name){
 if(!chapter||!["learn","apply","prove"].includes(name))return;
 remember();state.phase=name;preferEditorWhenCoding();render();
}
function instance(){
 if(worker)return worker;
 worker=new Worker("./src/p01-worker.mjs",{type:"module"});
 worker.onmessage=e=>{
  if(!pending||e.data?.id!==pending.id)return;
  const p=pending;pending=null;clearTimeout(p.timer);busy=false;
  el("run-button").disabled=false;el("p01-check").disabled=false;p.resolve(e.data);
 };
 worker.onerror=e=>{
  const p=pending;pending=null;
  if(p){clearTimeout(p.timer);p.resolve({ok:false,error:"Could not load real Python: "+(e.message||"worker/network error")});}
  worker?.terminate();worker=null;busy=false;
  el("run-button").disabled=false;el("p01-check").disabled=false;
 };
 return worker;
}
function send(type,fields){
 if(busy)return Promise.resolve({ok:false,error:"Python is already running."});
 busy=true;el("run-button").disabled=true;el("p01-check").disabled=true;status("Loading/running real Python");
 return new Promise(resolve=>{
  const id=++seq;
  const timer=setTimeout(()=>{
   if(pending?.id!==id)return;
   pending=null;worker?.terminate();worker=null;busy=false;
   el("run-button").disabled=false;el("p01-check").disabled=false;
   resolve({ok:false,error:"Python did not finish. Check code or connectivity; your draft is preserved."});
  },isImaging(activeId)?180000:60000);
  pending={id,resolve,timer};
  (async()=>{
    try{
      const selected=isImaging(activeId)?(bridge()?.getAnalysisFiles?.()||[]):[];
      const files=await Promise.all(selected.map(async file=>({name:file.name,bytes:await file.arrayBuffer()})));
      if(pending?.id!==id)return;
      instance().postMessage(Object.assign({id,type,files},fields),files.map(f=>f.bytes));
    }catch(e){
      if(pending?.id!==id)return;
      clearTimeout(timer);pending=null;busy=false;
      el("run-button").disabled=false;el("p01-check").disabled=false;
      resolve({ok:false,error:"Cannot stage selected image files: "+String(e)});
    }
  })();
 });
}
function firstExerciseResult(action, passed, stdout = "") {
 if(activeId==="P01" && state.goal===0)
  document.dispatchEvent(new CustomEvent("bps:exercise-result",{detail:{action,passed,stdout}}));
}
async function run(){
 if(!active()||busy)return;
 const k=key(),code=bridge()?.readCode()??"";
 if(!hasExecutableCode(code)){
  output("Write Python below the task comments, then press Run.");
  status("Awaiting learner code");firstExerciseResult("run",false);return;
 }
 const result=await send("run",{code,inputs:task().preview_inputs||{}});
 if(!active()||key()!==k)return;
 if(!result.ok){output(result.error,true);status("Python unavailable");firstExerciseResult("run",false);return;}
 const r=result.result;
 output([r.stdout,r.stderr,r.traceback].filter(Boolean).join("\n"),!!r.traceback,r.figures||[]);
 if(key()===k)progress(r.traceback?"needs_review":"explored");
 firstExerciseResult("run",!r.traceback,r.stdout ?? "");
 status("Python 3 · real execution"+(r.traceback?" · traceback":""));
}
async function check(){
 if(!active()||state.phase==="learn"||busy)return;
 const cases=task().public_checks||[],k=key(),code=bridge()?.readCode()??"";
 if(!cases.length){output("This activity has no automatic coding check. Continue to Prove.",false);return;}
 if(!hasExecutableCode(code)){
  output("Write your Python solution below the task comments before checking.");
  status("Awaiting learner code");publishArcadeCheck("empty");firstExerciseResult("check",false);return;
 }
 const result=await send("check",{code,cases});
 if(!active()||key()!==k)return;
 if(!result.ok){output(result.error,true);status("Python unavailable");publishArcadeCheck("runtime");firstExerciseResult("check",false);return;}
 const r=result.results||[];
 if(!r.length){output("No check results were returned. Try again.",true);publishArcadeCheck("runtime");return;}
 const bad=r.findIndex(x=>x.traceback||x.checks.some(y=>!y.passed));
 if (bad < 0 && goal().id === "P01-G01" && state.phase === "apply") {
  const missedPrint = r.some((item,index) => {
   const {specimen,fields} = cases[index].inputs;
   return !item.stdout.split(/\r?\n/).includes(specimen + ": " + fields + " fields");
  });
  if (missedPrint) {
   const advice = "Your report contains the right label. Print report so the label appears in the output.";
   output(advice);progress("needs_review");publishArcadeCheck("retry",advice);
   firstExerciseResult("check",false);status("Python 3 · practice checks");
   return;
  }
 }
 if(bad>=0){
  const item=r[bad],f=item.checks.find(x=>!x.passed);
  const diagnostic=(item.traceback||f?.error||"");
  const errorType=diagnostic.match(/\b(NameError|ZeroDivisionError|ValueError|TypeError|SyntaxError|IndentationError)\b/)?.[0];
  const missing = !item.traceback && f?.error?.trim().match(/NameError: name '([A-Za-z_]\w*)' is not defined\b/);
  let assignmentHint;
  if (missing && f.expression.match(/^\s*([A-Za-z_]\w*)\s*==/)?.[1] === missing[1]) {
    const printed = item.stdout.trim();
    const observation = printed && printed.length <= 80 ? "Your code printed “" + printed + "”. " : "";
    assignmentHint = observation + "Store the result in " + missing[1] + ", then run again.";
    if (goal().id === "P01-G01" && missing[1] === "report" && printed === [cases[bad].inputs.specimen, ":", cases[bad].inputs.fields].join(" ")) {
      assignmentHint = "You printed the specimen ID and the count. Store the result in report. Put the colon directly after the ID and add the word fields.";
    }
  }
  const advice=assignmentHint || goal()?.feedback?.[errorType] || (bad>0?goal()?.feedback?.hardcoded:null)
    || task()?.practice_feedback?.check || (errorType?"Inspect the failing line and variables in the traceback.":"Check that your result uses the supplied inputs and expected units.");
  const reason=item.traceback||f?.error||"Practice condition failed: "+f?.expression;
  const inputLines=Object.entries(cases[bad].inputs||{}).map(([name,value])=>name+" = "+pyLiteral(value)).join("\n");
  output("Test input (Python):\n"+inputLines+"\n"+reason+"\n\nDiagnostic: "+advice,true);
  if(key()===k)progress("needs_review");
  publishArcadeCheck("retry",advice);
 }else{
  let classification=state.hints[k]?"guided":"practice_passed";
  const g=goal();
  if(g?.id.endsWith("-CAPSTONE")&&!state.capstoneFirstPassAt)state.capstoneFirstPassAt=Date.now();
  if(g?.id.endsWith("-REVIEW")){
    const delayed=state.capstoneFirstPassAt && Date.now()-state.capstoneFirstPassAt >= 24*3600*1000;
    classification=delayed?"delayed_practice_passed":"review_practice_passed";
  }
  const feedback=task()?.practice_feedback;
  const explanation=feedback?"\n\nWhy it worked: "+feedback.why+"\nThink next: "+feedback.probe:"";
  output("Passed "+r.length+" changed-input checks with real Python."+
    (r[0]?.stdout?"\n"+r[0].stdout:"")+explanation+
    "\n\nPublic practice checks are not independent or retained mastery."+
    (g?.id.endsWith("-REVIEW")?"\nResult: "+(classification==="delayed_practice_passed"?"delayed practice recorded":"early review practice recorded")+".":""));
  if(key()===k)progress(classification);
  el("p01-evidence").textContent="Last attempt: "+classification.replaceAll("_"," ");
  publishArcadeCheck(state.hints[k]?"assisted":"passed");
 }
 firstExerciseResult("check",bad<0);
 status("Python 3 · practice checks");
}
function syncActivity(){
 const visible=active();
 document.body.classList.toggle("p01-active",visible);
 const navigation=el("p01-navigation");
 if(navigation)navigation.hidden=!visible;
 const realLink=el("bps-real-data-project");if(realLink)realLink.hidden=activeId!=="I13"||!visible;
 const advancedDocs=el("bps-advanced-docs");if(advancedDocs)advancedDocs.hidden=!A_IDS.includes(activeId)||!visible;
 const returnLink=el("bps-standard-return");if(returnLink)returnLink.hidden=!advancedLab||!visible;
 el("run-button").disabled=!visible||busy;
 const checkButton=el("p01-check");
 if(checkButton)checkButton.disabled=!visible||busy;
 if(!visible)el("run-button").title="Select a course chapter to run Python.";
}
function pyLiteral(value){
 if(value===null)return "None";
 if(value===true)return "True";
 if(value===false)return "False";
 if(typeof value==="string")return JSON.stringify(value);
 if(typeof value==="number"){
  if(!Number.isFinite(value))throw new Error("Cannot export a non-finite numeric training input.");
  return String(value);
 }
 if(Array.isArray(value))return "["+value.map(pyLiteral).join(", ")+"]";
 if(typeof value==="object"){
  return "{"+Object.entries(value).map(([key,item])=>JSON.stringify(key)+": "+pyLiteral(item)).join(", ")+"}";
 }
 throw new Error("Unsupported standalone input type");
}
function exportPython(){
 if(!active()||!(goal()?.id.endsWith("-CAPSTONE")||goal()?.id.endsWith("-REVIEW")))return;
 const vars={...(task().preview_inputs||{})};
 if(isImaging(activeId)&&vars.image_path==="/home/pyodide/witz_published_figure.png")vars.image_path="./assets/witz/fluorescence-single.png";
 const preamble=Object.entries(vars).map(([name,value])=>name+" = "+pyLiteral(value)).join("\n");
 const localImages=isImaging(activeId)?bridge()?.getAnalysisFiles?.()||[]:[];
 const localPrelude=isImaging(activeId)?[
  "# Browser-selected file paths are ephemeral; put originals beside this .py script.",
  "# Do not substitute a rendered PNG for the original analysis data.",
  "uploaded_image_paths = "+pyLiteral(localImages.map(f=>"./"+f.name)),
  ""
 ].join("\n"):"";
 const code=bridge()?.readCode()||"";
 if(!hasExecutableCode(code)){output("Write your Python program before exporting.");return;}
 const source=["# BioPython Studio "+activeId+" · original learner code",
 (A_IDS.includes(activeId)?"# Synthetic practice inputs; independently verify original TIFF sources, annotations and biological study groups.":({Python:"# Synthetic microscopy records and example calibration, not real image measurements.",Microscopy:"# Witz/HPA published RGB figure; image analysis requires independently validated raw data.",NGS:"# Synthetic sequence reads unless separately attributed. Not real biological sequencing.",ML:"# Synthetic biological samples; no external predictive accuracy or clinical validation."})[stageOf(activeId)]),
 "# The assignments below reproduce one supplied practice input.",preamble,"",localPrelude,code,""].join("\n");
 const blob=new Blob([source],{type:"text/x-python;charset=utf-8"});
 const url=URL.createObjectURL(blob);
 const link=document.createElement("a");
 link.href=url;link.download=chapter?.final_project?.name||"scientific_program.py";
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function populateChapterOptions(selector){
 selector.replaceChildren();
 const add=(parent,id)=>{
  if(!chapterTitles[id])return;
  const opt=document.createElement("option");opt.value=id;
  opt.textContent=id+" · "+chapterTitles[id];parent.append(opt);
 };
 if(selectedStage()==="Advanced"){
  for(const [label,ids] of [
   ["Research foundations · A00–A03",A_IDS.slice(0,4)],
   ["Research applications · A05–A07",A_IDS.slice(4)]
  ]){
   const group=document.createElement("optgroup");group.label=label;
   ids.forEach(id=>add(group,id));selector.append(group);
  }
 }else stageIds().forEach(id=>add(selector,id));
 selector.value=activeId;
}
function refreshChapterOptions(){
 const selector=el("bps-chapter-select");
 if(selector)populateChapterOptions(selector);
}
function refreshGoalOptions(selector=el("p01-goal-select")){
 if(!selector)return;
 selector.replaceChildren();
 goals().forEach((g,i)=>{
  const o=document.createElement("option");
  o.value=String(i);o.textContent=(i+1)+". "+g.title;
  selector.append(o);
 });
}
let navigationVersion = 0;
async function switchChapter(next){
 const version = ++navigationVersion;
 if (!KEYS[next] || next === activeId || busy) {
  bridge()?.selectStage?.(stageOf(activeId));
  refreshChapterOptions();
  syncActivity();
  render();
  document.body.removeAttribute("data-course-startup");
  return;
 }
 remember();
 document.body.setAttribute("data-course-startup", "");
 el("course-startup-message").textContent = "Loading " + next + "…";
 try {
  await loadChapter(next);
 } catch {
  if (version !== navigationVersion) return;
  bridge()?.selectStage?.(stageOf(activeId));
  refreshChapterOptions();
  syncActivity();
  render();
  document.body.removeAttribute("data-course-startup");
  window.alert("Couldn’t load " + next + ". Select the chapter to try again.");
  return;
 }
 if (version !== navigationVersion) return;
 document.body.removeAttribute("data-course-startup");
 activeId=next;chapter=chapters[next];state=states[next];
 rememberLast(next);
 state.goal=Math.max(0,Math.min(state.goal,goals().length-1));
 refreshGoalOptions();refreshChapterOptions();
 syncActivity();
 bridge()?.selectPhase?.(state.phase);
 bridge()?.expandLesson?.(!newerChapter()||state.phase==="learn");
 if(isImaging(activeId))bridge()?.ensureExampleImage?.();
 render();save();
 const projectLink=el("bps-real-data-project");if(projectLink)projectLink.hidden=activeId!=="I13";
 const advancedDocs=el("bps-advanced-docs");
 if(advancedDocs){advancedDocs.hidden=!A_IDS.includes(activeId);advancedDocs.href="./projects/advanced/"+activeId.toLowerCase()+"/README.md";}
}
function mount(){
 const nav=document.querySelector(".sidebar-section");nav.querySelector(".quiet-text")?.remove();
 const chapterLabel=document.createElement("label");chapterLabel.htmlFor="bps-chapter-select";chapterLabel.textContent="Chapter";chapterLabel.className="p01-label";
 const chapterSelect=document.createElement("select");chapterSelect.id="bps-chapter-select";chapterSelect.setAttribute("aria-label","Choose course chapter");
 chapterSelect.addEventListener("change",()=>switchChapter(chapterSelect.value));
 const label=document.createElement("label");label.id="p01-goal-label";label.htmlFor="p01-goal-select";label.textContent="Task";label.className="p01-label";
 const select=document.createElement("select");select.id="p01-goal-select";select.setAttribute("aria-label","Choose a task");
 refreshGoalOptions(select);
 select.addEventListener("change",()=>chooseGoal(Number(select.value)));
 const evidence=document.createElement("p");evidence.id="p01-evidence";evidence.className="p01-quiet";
 const navigation=document.createElement("div");navigation.id="p01-navigation";navigation.append(chapterLabel,chapterSelect,label,select,evidence);
 nav.append(navigation);
  refreshChapterOptions();
 const pane=el("phase-panel"),prediction=document.createElement("p");prediction.id="p01-predict";prediction.className="p01-context";
 const hint=document.createElement("button");hint.type="button";hint.id="p01-hint";hint.className="subtle-button";hint.textContent="Hint";
 const hintText=document.createElement("p");hintText.id="p01-hint-text";hintText.className="p01-context";
 hint.addEventListener("click",()=>{const options=goal()?.hints[state.phase]||[];const count=state.hints[key()]||0;if(count<options.length){state.hints[key()]=count+1;showHints();save();}});
 const details=document.createElement("details");const summary=document.createElement("summary");summary.textContent="Scientific context";
 const caution=document.createElement("p");caution.id="p01-context";details.append(summary,caution);
 const link=document.createElement("a");link.id="bps-chapter-link";link.href="./content/chapters/"+activeId+"_COMPLETE.md";link.target="_blank";link.rel="noopener";link.textContent="Read more";
 const teaching=document.createElement("div");teaching.id="p01-detail-root";
 pane.append(prediction,teaching,hint,hintText,details,link);
 const projectLink=document.createElement("a");
 projectLink.id="bps-real-data-project";
 projectLink.href="./projects/real-microscopy/START_HERE.md";
 projectLink.target="_blank";projectLink.rel="noopener";
 projectLink.textContent="I13 · Real-image project";
 projectLink.hidden=activeId!=="I13";
 pane.append(projectLink);
 const advancedDocs=document.createElement("a");advancedDocs.id="bps-advanced-docs";
 advancedDocs.href="./projects/advanced/"+activeId.toLowerCase()+"/README.md";advancedDocs.target="_blank";
 advancedDocs.rel="noopener noreferrer";advancedDocs.textContent="Advanced project · local data guide";
 advancedDocs.hidden=!A_IDS.includes(activeId);
 const standardReturn=document.createElement("a");standardReturn.id="bps-standard-return";
 standardReturn.href="./";standardReturn.textContent="Return to standard course";
 standardReturn.hidden=!advancedLab;
 pane.append(advancedDocs,standardReturn);
 const checker=document.createElement("button");checker.type="button";checker.id="p01-check";checker.className="subtle-button";checker.textContent="Check";
 const exportButton=document.createElement("button");
 exportButton.id="p01-export";exportButton.className="subtle-button";exportButton.type="button";
 exportButton.textContent="Export";exportButton.title="Download standalone Python script (.py)";exportButton.setAttribute("aria-label","Export runnable Python script");exportButton.hidden=true;
 exportButton.addEventListener("click",exportPython);
 el("run-button").before(checker,exportButton);checker.addEventListener("click",check);el("run-button").addEventListener("click",run);
 el("result-output").addEventListener("click",()=>{if(lastOutput)restoreOutput();});
 el("clear-code").addEventListener("click",()=>{if(active()){state.drafts[key()]=bridge()?.readCode()??"";save();}});
 document.querySelectorAll("[data-phase]").forEach(b=>{
  b.addEventListener("click",()=>choosePhase(b.dataset.phase));
  b.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight"].includes(e.key))queueMicrotask(()=>choosePhase(document.querySelector('[data-phase][aria-selected="true"]')?.dataset.phase||"learn"));});
 });
 document.querySelectorAll("[data-stage]").forEach(b=>b.addEventListener("click",()=>{
  const target=({Python:lastP,Microscopy:lastI,NGS:lastN,ML:lastL,Advanced:lastA})[b.dataset.stage];
   if(target && stageOf(activeId)!==b.dataset.stage)switchChapter(target);
   syncActivity();if(active()){render();if(newerChapter())preferEditorWhenCoding();else bridge()?.expandLesson?.(true);}
 }));
 document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();run();}});
 window.addEventListener("beforeunload",remember);
}
async function loadChapter(id) {
 if (chapters[id]) return;
 if (!loadingChapters.has(id)) {
  const request = fetch("./content/"+id.toLowerCase()+"/lesson.json").then(async response => {
   if (!response.ok) throw Error(id+" content HTTP "+response.status);
   const data = await response.json();
   if(data.schema_version!=="bps.chapter.v1"||data.chapter_id!==id||data.goals?.length!==GOAL_COUNTS[id]||!data.capstone||!data.review)
    throw Error(id+" chapter import contract failed");
   chapters[id]=data;
   states[id]=loadState(id);
  }).finally(() => loadingChapters.delete(id));
  loadingChapters.set(id, request);
 }
 await loadingChapters.get(id);
}
async function start(){
 try{
  if (!KEYS[activeId]) activeId="P01";
  if(advancedLab && !A_IDS.includes(activeId))activeId="A00";
  await loadChapter(activeId);
   // Keep historical ?lab=advanced bookmarks working with their former layout.
   if(advancedLab)document.querySelector('[data-stage="Advanced"]').hidden=true;
  chapter=chapters[activeId];state=states[activeId];
  rememberLast(activeId);
  state.goal=Math.max(0,Math.min(state.goal,goals().length-1));
  if(stageOf(activeId)!=="Python")bridge()?.selectStage?.(stageOf(activeId));
  mount();bridge()?.selectPhase?.(state.phase);
  // Fresh visits start with the lesson closed; the learner can expand it using the header button.
  bridge()?.expandLesson?.(false);
  if(isImaging(activeId))bridge()?.ensureExampleImage?.();
  render();syncActivity();
  el("output-placeholder").textContent="Run to see the result."
  status("Python ready to load on first Run");
  // The lesson-change handler selects the requested skin before the workspace is shown.
  queueMicrotask(()=>document.body.removeAttribute("data-course-startup"));
 }catch(e){
  el("lesson-summary").textContent="Chapter loading failed";
  el("phase-description").textContent=String(e);
  status("Content unavailable; existing drafts preserved");
  el("course-startup-message").textContent="The lesson couldn’t load.";
  el("course-startup-retry").hidden=false;
 }
}
if (document.readyState === "complete") start();
else document.addEventListener("DOMContentLoaded", start, {once:true});
})();
"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const builder = window.BioPythonCodeBuilder;
  const {missions,stages,exercise,diagnose,schedule,literal}=window.QuestSteps;
  const tips = [
    ["Put the specimen first. Use braces to insert each variable into the label.", "Use the function that displays a value on screen."],
    ["Each name goes inside braces. Check which value belongs after channel."],
    ["Divide the length in pixels by the number of pixels in one micrometre."],
    ["Choose the conversion that keeps the decimal part.", "The task needs the name of the type as text."],
    ["The input is plate_id. The underscore is part of the name."],
    ["The documentation is stored on the function.", "Count the characters in sample_id."],
    ["Multiply the count per field by the number of fields."]
  ];
  const slot = (question,answer,...others) => ({question,answer,options:[answer,...others]});
  const extra = {
    4:{template:'result = f"{{{0}}}: {field_count} fields"',slots:[slot("Which name fixes the label?", "plate_id","plateid","plate_ID")]},
    5:{template:"documentation_line = {{0}}\nsample_length = {{1}}",slots:[
      slot("Get the built-in help text.", "len.__doc__","len(sample_id)","'len.__doc__'"),
      slot("Count the characters.", "len(sample_id)","len('sample_id')","sample_id")]},
    6:{template:"current_total = {{0}}",slots:[slot("Which expression works on new counts?", "current_count * multiplier","18","current_count + multiplier")]}
  };
  const saveKey = "biopython.quest.preview.1";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(saveKey)) || {}; } catch {}
  const catalog=window.BioPythonCourseCatalog;
  const params=new URLSearchParams(location.search);
  const imageProject=params.get("project")==="exopher-images";
  const project=imageProject?window.BioPythonExopherImages:
    params.get("project")==="exopher"?window.BioPythonExopherProject:null;
  const requested=params.get("chapter");
  const chapterId=imageProject?"EXOPHER-IMAGES":project?"EXOPHER":catalog.ids.includes(requested)?requested:"P01";
  const custom=chapterId==="P01";
  const chapterSaveKey=custom?saveKey:saveKey+"."+chapterId;
  if(!custom) {
    try { saved=JSON.parse(localStorage.getItem(chapterSaveKey))||{}; } catch { saved={}; }
  }
  const records=saved.records||{};
  let chapterTitle=catalog.titles[chapterId];
  const titleAt=n=>custom?missions[n].title:levels[n].title;
  let sound = !!saved.sound;
  let index=0, levels, level, puzzle, record, state, audio, worker, running=false, seq=0;
  let stage, mission, prediction;
  let minutes=[3,5,10].includes(saved.minutes)?saved.minutes:5;
  let sessionStart=Date.now(), hiddenAt=0;
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)hiddenAt=Date.now();
    else if(hiddenAt){sessionStart+=Date.now()-hiddenAt;hiddenAt=0;}
  });
  function save() {
    try { localStorage.setItem(chapterSaveKey,JSON.stringify({records,index,sound,minutes})); }
    catch { $("storage-warning").hidden=false; }
  }
  function chime(success) {
    if (!sound || !window.AudioContext) return;
    try { audio ||= new AudioContext(); } catch {return;}
    audio.resume().catch(()=>{});
    (success ? [523,659,784] : [330,262]).forEach((frequency,i)=>{
      const tone=audio.createOscillator(), gain=audio.createGain(), at=audio.currentTime+i*.085;
      tone.frequency.value=frequency;
      gain.gain.setValueAtTime(.055,at);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.18);
      tone.connect(gain).connect(audio.destination);
      tone.start(at); tone.stop(at+.2);
    });
  }
  function drawBuddy(happy) {
    const ctx=$("buddy").getContext("2d");
    ctx.clearRect(0,0,32,32);
    const mint="#58f1cd", shade="#27aea5", glass="#091630", white="#d8fff7", purple="#aa95ff";
    function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
    function star(x,y,c){rect(x-1,y,3,1,c);rect(x,y-1,1,3,c);}
    star(4,8,white);star(28,4,"#ffd588");star(2,22,purple);
    rect(14,3,2,5,shade);rect(13,1,4,3,"#ffd588");
    rect(9,6,12,16,shade);rect(6,8,18,12,shade);rect(7,7,16,12,mint);rect(9,6,12,2,white);
    rect(4,11,2,6,purple);rect(24,11,2,6,purple);
    rect(8,10,14,8,glass);rect(10,9,10,10,glass);
    for(const x of [10,17]){
      rect(x,12,3,happy?1:4,mint);
      if(happy){rect(x-1,13,1,1,mint);rect(x+3,13,1,1,mint);}
      else rect(x,12,1,1,white);
    }
    rect(10,21,10,6,mint);rect(14,22,2,4,glass);rect(13,23,4,2,glass);
    rect(8,26,6,3,shade);rect(16,26,6,3,shade);
    rect(7,22,3,4,white);rect(20,22,5,2,white);
    rect(25,17,4,10,white);rect(24,16,6,1,white);rect(26,18,2,7,glass);rect(26,21,2,5,purple);
    if(happy){star(6,3,"#ffd588");star(29,12,white);}
  }
  function actionButton(parent,label,fn) {
    const button=document.createElement("button");
    button.textContent=label;
    button.onclick=fn;
    parent.append(button);
    return button;
  }
  function updateProgress() {
    $("progress").replaceChildren(...levels.map((_,n)=>{
      const segment=document.createElement("i");
      const status=records[n]?.status;
      segment.className=status==="passed"?"done":status==="guided"?"guided":n===index?"current":"";
      return segment;
    }));
    const due=dueIndex()>=0;
    $("map").classList.toggle("ready",due);
    $("map").setAttribute("aria-label",due?"Challenge map · Review due":"Challenge map");
    $("level").textContent=(project?project.title+" · ":"")+(index+1)+" / "+levels.length+"  ·  "+(record.review?"Review · ":"")+(stage===7?"Example":stages[stage]);
  }
  function openLevel(n,review=false) {
    if(running)return;
    $("panel").close();
    index=n;
    mission=custom?missions[n]:null;
    const goal=levels[n];
    prediction=custom?window.BioPythonDiscovery.catalog[goal.id]:null;
    puzzle=custom?(builder.catalog[goal.id+":apply"]||extra[n]):null;
    record=records[n] ||= {};
    record.drafts ||= typeof record.draft==="string"?{5:record.draft}:{};
    record.helped ??= !!record.assisted;
    if(puzzle)record.answers=builder.clean(puzzle,record.answers);
    record.stage ??= project ? 5 : !custom ? 7 : n>=7 || record.typed || record.status ? 5 : record.answers.some(Boolean)?1:0;
    if(review){
      record.review=true;
      record.helped=false;
      record.missed=false;
      record.attempts=0;
      record.stage=custom?(n<7?6:5):(goal.phases.prove?.public_checks?.length?6:5);
      record.drafts[record.stage]="";
      delete record.win;
    }
    $("finish").hidden=true;
    $("play").hidden=false;
    enter(record.stage);
  }
  function enter(next){
    $("panel").close();
    if(record.stage!==next){
      delete record.win;
      record.attempts=0;
    }
    if(next>=1 && next<=4)record.helped=true;
    record.stage=stage=next;
    const goal=levels[index];
    if(custom)level=exercise(goal,index,stage,record.review);
    else {
      const phase=stage===7?"learn":stage===6||!goal.phases.apply?.public_checks?.length?"prove":"apply";
      const task=goal.phases[phase]||{};
      level={
        phase, title:goal.title,
        prompt:stage===7?(goal.worked_example?.predict||task.description||"Run the example and inspect the result."):task.description,
        target:stage===7||project?goal.why:"",
        starter:stage===7?(task.starter_code||goal.worked_example?.code||""):task.starter_code||"",
        inputs:task.preview_inputs||{},
        cases:stage===7?[]:task.public_checks||[],
        hint:goal.hints?.[phase]?.[0]||task.practice_feedback?.check||goal.why||"Compare your result with the task."
      };
    }
    $("quest-figures").replaceChildren();
    $("quest-upload").hidden=custom||!["I","A"].includes(chapterId[0]);
    state=record.win?"pass":"play";
    $("title").textContent=level.title;
    $("target-label").textContent=stage===0?"Look at this":"Target";
    $("target").textContent=stage===0?prediction.stimulus:level.target||"";
    $("inputs").replaceChildren();
    $("project-data").hidden=!project || imageProject;
    $("image-field").hidden=!imageProject;
    if(imageProject){
      const {pixels,threshold,manual_count}=level.inputs;
      const canvas=$("sample-field");
      canvas.width=pixels[0].length;
      canvas.height=pixels.length;
      const ctx=canvas.getContext("2d");
      pixels.forEach((row,y)=>row.forEach((value,x)=>{
        ctx.fillStyle="rgb("+value+","+value+","+value+")";
        ctx.fillRect(x,y,1,1);
      }));
      $("image-field-caption").textContent="Invented fluorescence field · cutoff "+threshold+
        (index===2?" · manual count "+manual_count:"");
      $("image-pixels").textContent=pixels.map(row=>row.map(v=>String(v).padStart(3)).join(" ")).join("\n");
    }
    if(project && !imageProject){
      const dataset=level.inputs.csv_text;
      $("project-csv").textContent=dataset;
      $("download-csv").href="data:text/csv;charset=utf-8,"+encodeURIComponent(dataset);
    }
    if(stage!==0 && !project)for(const [name,value] of Object.entries(custom?level.cases[0].inputs:level.inputs)){
      const line=document.createElement("span"), val=document.createElement("b");
      val.textContent=literal(value);
      line.append(name+" = ",val);
      $("inputs").append(line);
    }
    $("example").hidden=!$("target").textContent && !$("inputs").childElementCount;
    $("target-label").hidden=!$("target").textContent;
    if(!custom)$("target-label").textContent="Why it matters";
    $("code").value=record.drafts[stage]??(stage===4?mission.broken:level.starter||"");
    $("code").placeholder=stage===3?"Type the missing part":"Write Python here…";
    $("code").setAttribute("aria-label",stage===3?"Missing part":"Your Python code");
    $("code").rows=stage===3?1:index>=7?7:4;
    $("code").classList.toggle("short",stage===3);
    if(record.win)paintFeedback(record.win,true);
    save();render();
    $("title").focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function choice(value,handler){
    const button=actionButton($("choices"),value,handler);
    button.dataset.key="ABC"[$("choices").childElementCount-1];
    button.disabled=running;
  }
  function blank(code){
    $("program").replaceChildren();
    code.split("___").forEach((part,i)=>{
      if(i){
        const mark=document.createElement("mark");
        mark.textContent=i===1?"?":"…";
        $("program").append(mark);
      }
      $("program").append(part);
    });
  }
  function guidedStep(){
    const step=record.answers.indexOf(null);
    const assembled=builder.assemble(puzzle,record.answers,true);
    const lines=assembled.split("\n");
    blank(step<0?assembled:lines.slice(0,lines.findIndex(line=>line.includes("___"))+1).join("\n"));
    if(step<0){$("prompt").textContent="Ready to run?";return;}
    $("prompt").textContent=index===0?(step===0?"Which expression builds this label?":"Which function displays the label?"):puzzle.slots[step].question;
    $("action").hidden=true;
    builder.options(puzzle,step,levels[index].id).forEach(value=>choice(value,()=>{
      if(value!==puzzle.slots[step].answer)return retry(tips[index][step]);
      record.answers[step]=value;
      state="play";save();render();
      $("prompt").focus({preventScroll:true});
    }));
  }
  function arrange(){
    const step=record.placed||0, lines=mission.order;
    $("program").textContent=lines.slice(0,step).join("\n")||"1. …";
    $("prompt").textContent=step===lines.length?"Ready to run?":mission.arrange||"Tap each line in the order it should run.";
    if(step===lines.length)return;
    $("action").hidden=true;
    const order=index%2?[1,2,0]:[2,0,1];
    order.filter(i=>i>=step).forEach(i=>choice(lines[i],()=>{
      if(i!==step)return retry(mission.why);
      record.placed=step+1;
      state="play";save();render();
      $("prompt").focus({preventScroll:true});
    }));
  }
  function render(){
    updateProgress();
    drawBuddy(state==="pass");
    $("feedback").hidden=state==="play";
    $("mission").hidden=state==="pass";
    $("map").disabled=running;
    $("chapters").disabled=running;
    $("start-here").disabled=running;
    $("choices").replaceChildren();
    $("action").disabled=running;
    $("cancel-run").hidden=!project||!running;
    $("action").hidden=false;
    $("guide").hidden=true;
    $("help").hidden=state==="pass"||running;
    if(state==="pass"){
      const next=record.win.next;
      const finished=!levels.some((g,n)=>n>index && !records[n]?.status);
      if(project && levels[index].final && !record.interpreted){
        $("action").textContent="Interpret the plot →";
        return;
      }
      $("action").textContent=next===null?(finished?"See results →":"Next challenge →"):
        ({1:"Build with taps →",2:"Arrange lines →",3:"Fill the gap →",4:"Fix a bug →",5:"Write code →",6:"Try new data →"})[next];
      $("guide").hidden=!(stage===0 && next===5);
      return;
    }
    $("code").hidden=stage<3;
    $("code").readOnly=running;
    $("program").hidden=stage===0 || stage>=4;
    $("action").textContent=running?(project?"Starting Python…":"Running Python…"):level.cases.length?"Run & check":stage===7?"Run example":"Run Python";
    if(stage===0){
      $("action").hidden=true;
      $("prompt").textContent=prediction.prompt;
      prediction.choices.forEach((value,i)=>choice(value,()=>{
        if(i!==prediction.correct)return retry(prediction.feedback[i]);
        const skip=!record.missed && !record.helped;
        win("✓ Correct!",prediction.feedback[i],skip?5:1);
      }));
    }else if(stage===1)guidedStep();
    else if(stage===2)arrange();
    else if(stage===3){
      blank(mission.gap);
      $("prompt").textContent="What goes in the gap?";
    }else{
      $("prompt").textContent=stage===4?mission.bug:level.prompt;
      if(stage>=5 && puzzle && record.attempts>=2 && !record.helped && !running){
        $("guide").hidden=false;
        $("help").hidden=true;
      }
    }
  }
  function paintFeedback(info,pass){
    $("feedback").className=pass?"pass":"retry";
    $("verdict").textContent=info.title;
    $("reason").textContent=info.reason;
    $("output").hidden=!info.printed;
    $("output").textContent=info.printed||"";
    const art=$("result-art");
    art.replaceChildren();art.hidden=true;
    if(!pass || stage===0 || !custom)return;
    const v=level.cases[0].inputs;
    const count=index===6?(stage===6?(v.baseline+v.adjustment)/v.scale:v.current_count*v.multiplier):
      v.fields??v.field_count??v.field_total??v.observed??v.count;
    const length=index===2?(stage===6?v.displacement_pixels/v.calibration_px_per_um:v.segment_pixels/v.scale_px_per_um):
      v.pixels?v.pixels/v.pixels_per_um:null;
    const name=v.specimen??v.specimen_id??v.sample??v.plate_id??v.record_id??v.condition;
    art.hidden=false;
    if(length){
      const bar=document.createElement("i");
      bar.className="ruler";
      bar.style.width=Math.min(100,length*3)+"%";
      art.append(length+" µm",bar);
    }else if(Number.isInteger(count)){
      const dots=document.createElement("div");
      dots.className="dots";
      dots.setAttribute("aria-hidden","true");
      for(let j=0;j<Math.min(count,24);j++)dots.append(document.createElement("i"));
      art.append(index===6?level.target:(name+" · "+count+(v.observed!==undefined?" observations":" fields")),dots);
    }else art.append(level.target);
  }
  function showFeedback(info,pass){
    state=pass?"pass":"retry";
    paintFeedback(info,pass);
    save();render();chime(pass);
    if(pass){
      window.scrollTo(0,0);
      $("action").focus({preventScroll:true});
    }else $("feedback").scrollIntoView({block:"nearest"});
  }
  function retry(reason,printed="",count=true){
    if(count){
      record.missed=true;
      record.attempts=(record.attempts||0)+1;
    }
    showFeedback({title:count?"Almost there":"Try again",reason,printed},false);
  }
  function win(title,reason,next,printed=""){
    record.win={title,reason,next,printed};
    showFeedback(record.win,true);
  }
  let cancelRun=null;
  function runPython(code) {
    return new Promise((resolve,reject)=>{
      const id=++seq;
      let phase="runtime";
      const fail=message=>{
        clearTimeout(timer);
        cancelRun=null;
        worker?.terminate();worker=null;
        reject(new Error(message));
      };
      const timer=setTimeout(()=>{
        const message={
          runtime:"Python took too long to start. Try again when your connection is stable.",
          packages:"The Python libraries took too long to load. Try again so the browser can reuse any completed downloads.",
          code:"Python loaded, but the code took too long to finish. Check for loops that never end."
        };
        fail(message[phase]);
      },project?90000:45000);
      cancelRun=()=>fail("Run stopped. Your code is still here.");
      try {
        worker ||= new Worker("./src/p01-worker.mjs",{type:"module"});
        worker.onerror=()=>fail("The browser couldn’t start Python. Check your connection and try again.");
        worker.onmessage=({data})=>{
          if(data.id!==id)return;
          if(data.progress){
            phase=data.progress;
            $("action").textContent={
              runtime:"Starting Python…",packages:"Loading libraries…",code:"Checking your code…"
            }[phase];
            return;
          }
          if(!data.ok){
            const detail=String(data.error||"").split("\n")[0].slice(0,200);
            return fail(detail||"Python couldn’t finish. Try again.");
          }
          clearTimeout(timer);
          cancelRun=null;
          resolve(data.results||[data.result]);
        };
        const fields=level.cases.length?{type:"check",cases:level.cases,renderFirst:!!(project && levels[index].plot)}:{type:"run",inputs:level.inputs};
        const selected=$("quest-upload").hidden?[]:Array.from($("quest-files").files);
        Promise.all(selected.map(async file=>({name:file.name,bytes:await file.arrayBuffer()}))).then(files=>{
          if(worker)worker.postMessage({id,code,files,reportProgress:!!project,...fields},files.map(file=>file.bytes));
        }).catch(()=>fail("Couldn’t prepare this run. Try again."));
      } catch {fail("The browser couldn’t start Python. Try again.");}
    });
  }
  async function check(){
    let code=$("code").value;
    if(stage===1)code=builder.assemble(puzzle,record.answers);
    if(stage===2)code=mission.order.join("\n");
    if(!code?.trim())return retry("Type your Python first.","",false);
    if(stage===3)code=mission.gap.replace("___",()=>code.trim());
    $("code").blur();
    running=true;state="play";render();
    try{
      const results=await runPython(code);
      const message=diagnose(index,level,results);
      running=false;
      const printed=results[0]?.stdout.trim().slice(0,custom?240:4000)||"";
      $("quest-figures").replaceChildren();
      if(message)return retry(message,printed);
      if(!level.cases.length){
        if(results[0]?.traceback)return retry(results[0].traceback.trim().split("\n").pop(),printed);
        win("Python ran",stage===7?(levels[index].prediction_answer||"Inspect the output, then try the exercise."):"Review the result against the task.",stage===7?5:null,printed);
        for(const uri of results[0]?.figures||[]){
          const img=document.createElement("img");
          img.src=uri;
          img.alt="Plot generated by your Python code";
          $("quest-figures").append(img);
        }
        return;
      }
      const last=custom?(stage===6||index>=7):!(level.phase==="apply" && levels[index].phases.prove?.public_checks?.length);
      const verified="Passed "+results.length+" input sets.";
      if(last){
        if(project && levels[index].plot){
          if(!results[0]?.figures?.length)return retry("The values passed, but Python couldn’t display the figure. Try running again.",printed,false);
          record.notebookCode=code;
        }
        const independent=!record.helped;
        if(!(project && levels[index].final) && record.status!=="passed")record.status=independent?"passed":"guided";
        const days=schedule(record,Date.now(),independent && !record.missed);
        const reason=imageProject && index===2?"At this cutoff, one field has an extra bright speck and the other has a dim spot the mask misses. Check both kinds of error.":project && levels[index].plot?"Your figure has one dot per replicate. Describe what you see and what four invented replicates can tell you.":stage===6?"Your code works with new data.":mission?.success||"Your solution passed.";
        if(project && levels[index].final)record.interpreted=false;
        win(project && levels[index].final?"✓ Plot passed":independent?"✓ Mission complete":"✓ Guided win",reason+" "+verified+(days===1?" Review tomorrow.":" Review in "+days+" days."),null,printed);
        if(project && levels[index].plot){
          const uri=results[0].figures[0];
          const img=document.createElement("img");
          img.src=uri;
          img.alt="Mean exopher count per field, one dot per biological replicate";
          const download=document.createElement("a");
          download.href=uri;
          download.download="exopher-replicates.png";
          download.textContent="Save figure";
          $("quest-figures").append(img,download);
          addNotebookLink($("quest-figures"));
        }
      }else{
        const reason=!custom?"Your solution passed. Try the follow-up exercise.":stage===2?mission.why:stage===4?"Bug fixed. Now write your own version.":mission.success;
        win("✓ Correct!",reason+" "+verified,custom?stage+1:6,printed);
      }
    }catch(error){running=false;retry(error.message,"",false);}
  }
  function sheet(title) {
    $("heading").textContent=title;
    $("options").replaceChildren();
    if(!$("panel").open)$("panel").showModal();
    return $("options");
  }
  function dueIndex(){
    return levels.findIndex((g,n)=>records[n]?.due<=Date.now() && !(records[n].review && !records[n].win));
  }
  function showStart(){
    const list=sheet("Start here");
    const intro=document.createElement("p");
    intro.textContent="Your path through BioPython starts with one figure from invented exopher measurements.";
    list.append(intro);
    const launch=document.createElement("a");
    launch.className="start-project";
    launch.href="./p01-arcade.html?project=exopher";
    launch.textContent=project && !imageProject?"Resume Exopher Data Project →":"Start Exopher Data Project →";
    list.append(launch);
    addImageProjectLink(list);
    const path=document.createElement("ol");
    for(const text of ["Analyze a table of microscope measurements","Measure objects in images","Test a model on new biological replicates","Share an analysis someone else can run"]){
      const item=document.createElement("li");
      item.textContent=text;
      path.append(item);
    }
    list.append(path);
    actionButton(list,"Browse all chapters",showChapters);
  }
  function showChapters(){
    const list=sheet("Choose a chapter");
    actionButton(list,"Start here →",showStart);
    const names=["Python foundations","Microscopy and image analysis","Sequence analysis","Machine learning","Advanced research"];
    catalog.groups.forEach((ids,i)=>{
      const group=document.createElement("details");
      group.open=ids.includes(chapterId);
      const label=document.createElement("summary");
      label.textContent=names[i];
      group.append(label);
      for(const id of ids){
        const link=document.createElement("a");
        link.href="./p01-arcade.html?chapter="+id;
        link.textContent=id+" · "+catalog.titles[id];
        if(id===chapterId)link.setAttribute("aria-current","page");
        group.append(link);
      }
      list.append(group);
    });
  }
  function showMap(){
    if(running||!levels)return;
    const list=sheet(chapterTitle);
    actionButton(list,"Choose a chapter →",showChapters);
    if(project)actionButton(list,"Project overview",showStart);
    const caption=document.createElement("div");
    caption.className="caption";caption.textContent="Remind me to pause after";list.append(caption);
    const time=document.createElement("div");
    time.className="times";
    list.append(time);
    for(const value of [3,5,10]){
      const button=actionButton(time,value+" min",()=>{
        minutes=value;sessionStart=Date.now();save();$("panel").close();
      });
      button.setAttribute("aria-pressed",String(minutes===value));
    }
    const due=dueIndex();
    if(due>=0)actionButton(list,"Review now · "+titleAt(due),()=>openLevel(due,true)).className="due";
    levels.forEach((g,n)=>{
      const r=records[n], status=r?.status;
      const badge=status==="passed"?"✓ ":status==="guided"?"✓ Guided · ":"";
      const item=actionButton(list,(n+1)+". "+badge+titleAt(n),()=>openLevel(n,!!status && (r.stage===undefined || r.win?.next===null)));
      if(status)item.className=status==="guided"?"assisted":"passed";
      if(n===index)item.setAttribute("aria-current","step");
    });
    actionButton(list,"See results",()=>{$("panel").close();summary();});
  }
  function addImageProjectLink(parent){
    const link=document.createElement("a");
    link.href="./p01-arcade.html?project=exopher-images";
    link.textContent="Exopher Image Project →";
    parent.append(link);
  }
  function addNotebookLink(parent){
    if(!project?.notebook)return;
    const plotIndex=levels.findLastIndex((goal,n)=>goal.plot && records[n]?.notebookCode);
    if(plotIndex<0)return;
    const code=records[plotIndex].notebookCode;
    const dataset=levels[plotIndex].phases.apply.preview_inputs.csv_text;
    const link=document.createElement("a");
    link.href="data:application/x-ipynb+json;charset=utf-8,"+encodeURIComponent(project.notebook(code,dataset));
    link.download="exopher-data-project.ipynb";
    link.textContent="Save notebook for Colab or Jupyter";
    parent.append(link);
  }
  function summary(){
    $("play").hidden=true;
    $("finish").hidden=false;
    const completed=levels.filter((g,n)=>records[n]?.status).length;
    const guided=levels.filter((g,n)=>records[n]?.status==="guided").length;
    $("title").textContent=completed+" of "+levels.length+" passed";
    $("level").textContent="Chapter results";
    const line=document.createElement("p");
    line.textContent=(completed-guided)+" independent · "+guided+" guided";
    $("finish").replaceChildren(line);
    addNotebookLink($("finish"));
    if(project && !imageProject && completed===levels.length)addImageProjectLink($("finish"));
    const next=!record.status?index:levels.findIndex((g,n)=>!records[n]?.status);
    const review=levels.findIndex((g,n)=>records[n]?.status==="guided");
    if(next>=0)actionButton($("finish"),"Continue practice →",()=>{openLevel(next);if(state==="pass")proceed();});
    else if(review>=0)actionButton($("finish"),"Try without hints →",()=>openLevel(review,true));
    else actionButton($("finish"),"Choose a challenge",showMap);
    const nextChapter=catalog.ids[catalog.ids.indexOf(chapterId)+1];
    if(nextChapter && completed===levels.length){
      const link=document.createElement("a");
      link.href="./p01-arcade.html?chapter="+nextChapter;
      link.textContent="Next chapter · "+nextChapter+" →";
      $("finish").append(link);
    }
    actionButton($("finish"),"Choose a chapter →",showChapters);
    window.scrollTo(0,0);
  }
  function proceed(){
    if(record.win.next!==null)return enter(record.win.next);
    const n=levels.findIndex((g,i)=>i>index && !records[i]?.status);
    if(n<0)return summary();
    openLevel(n);
  }
  function interpret(){
    const list=sheet("What does one dot represent?");
    const feedback=document.createElement("p");
    feedback.setAttribute("role","status");
    for(const answer of ["One microscope field","One worm","One biological replicate, averaging its worm means"]){
      actionButton(list,answer,()=>{
        if(answer!=="One biological replicate, averaging its worm means"){
          feedback.textContent="Look at the last grouping step. Which ID gives you one row for each dot?";
          return;
        }
        record.interpreted=true;
        if(record.status!=="passed")record.status=record.helped?"guided":"passed";
        $("panel").close();
        save();
        summary();
      });
    }
    list.append(feedback);
  }
  function advance(){
    if(project && levels[index].final && !record.interpreted)return interpret();
    if(Date.now()-sessionStart < minutes*60000)return proceed();
    const list=sheet(minutes+" minutes done");
    const text=document.createElement("p");
    text.textContent="A good place to pause. You can pick up here later.";
    list.append(text);
    actionButton(list,"Keep going →",()=>{$("panel").close();sessionStart=Date.now();proceed();});
    actionButton(list,"Finish for now",()=>{$("panel").close();sessionStart=Date.now();summary();});
  }
  function positionActions(){
    const view=window.visualViewport;
    const inset=view && view.scale<=1.01 ? document.documentElement.clientHeight-view.height-view.offsetTop : 0;
    const typing=document.activeElement===$("code");
    document.body.classList.toggle("typing",typing);
    document.body.style.setProperty("--covered",typing ? Math.max(0,Math.round(inset))+"px":"0px");
  }
  window.visualViewport?.addEventListener("resize",positionActions);
  window.visualViewport?.addEventListener("scroll",positionActions);
  $("code").onfocus=positionActions;
  $("code").onblur=positionActions;
  $("actions").onpointerdown=event=>{
    if(document.body.classList.contains("typing"))event.preventDefault();
  };
  $("code").oninput=()=>{
    record.drafts[stage]=$("code").value;
    if(state==="retry"){state="play";$("feedback").hidden=true;}
    save();
  };
  function guide(){
    record.helped=true;
    record.answers=builder.clean(puzzle,[]);
    record.placed=0;
    delete record.drafts[3];delete record.drafts[4];
    enter(1);
  }
  $("guide").onclick=guide;
  $("help").onclick=()=>{
    const options=sheet("Need a hand?");
    actionButton(options,"Ask AI",()=>{
      $("panel").close();
      window.BioPythonTutor.open({
        title:level?.title,task:$("prompt").textContent,
        code:$("code").hidden?"":$("code").value,
        result:state==="play"?"":[$("reason").textContent,$("output").hidden?"":$("output").textContent].filter(Boolean).join("\n"),
        failed:state==="retry",onHelp:()=>{record.helped=true;save();}
      });
    });
    if(puzzle && (stage===0 || stage>=5))actionButton(options,"Guide me step by step",guide);
    if(stage>=1 && stage<=4)actionButton(options,"Restart this step",()=>{
      if(stage===1)record.answers=builder.clean(puzzle,[]);
      if(stage===2)record.placed=0;
      delete record.drafts[stage];enter(stage);
    });
    actionButton(options,"Give me a hint",()=>{
      record.helped=true;save();
      const p=document.createElement("p");
      p.textContent=stage===2?mission.why:stage===0?prediction.feedback[prediction.correct]:stage===3?
        "Try “"+mission.word+"” in the gap. "+level.hint:level.hint;
      options.replaceChildren(p);
      actionButton(options,"Back to challenge",()=>$("panel").close());
    });
    if(project){
      const review=document.createElement("a");
      review.href="./p01-arcade.html?chapter="+levels[index].chapter;
      review.target="_blank";
      review.rel="noopener";
      review.textContent="Practice this skill · "+levels[index].chapter+" ↗";
      options.append(review);
      if(index===1){
        const tables=document.createElement("a");
        tables.href="./p01-arcade.html?chapter=I08";
        tables.target="_blank";
        tables.rel="noopener";
        tables.textContent="More table practice · I08 ↗";
        options.append(tables);
      }
    }
    actionButton(options,"▶ Watch chapter example",async()=>{
      $("panel").close();
      record.helped=true;save();
      const player=window.BioPythonExamples;
      if(!await player?.openChapter(project?levels[index].chapter:chapterId,$("help")))retry("Example unavailable. "+level.hint,"",false);
    });
    if(stage<5||stage===7)actionButton(options,"Write my own code",()=>enter(5));
    if(index<levels.length-1)actionButton(options,"Skip for now",()=>openLevel(index+1));
  };
  $("action").onclick=()=>{
    if(running)return;
    if(state==="pass")advance();
    else check();
  };
  $("cancel-run").onclick=()=>cancelRun?.();
  $("map").onclick=showMap;
  $("start-here").onclick=()=>{if(!running)showStart();};
  $("chapters").onclick=()=>{if(!running)showChapters();};
  $("close").onclick=()=>$("panel").close();
  function showSound(){
    $("sound").textContent=sound?"Sound on":"Sound off";
    $("sound").setAttribute("aria-pressed",String(sound));
  }
  $("sound").onclick=()=>{sound=!sound;showSound();save();if(sound)chime(true);};
  async function start(){
    drawBuddy(false);showSound();
    $("map").disabled=true;
    try{
      let chapter=project;
      if(!project){
        const response=await fetch("./content/"+chapterId.toLowerCase()+"/lesson.json");
        if(!response.ok)throw Error();
        chapter=await response.json();
      }
      chapterTitle=chapter.title||chapterTitle;
      levels=[...chapter.goals,chapter.capstone,chapter.review].filter(goal=>goal?.phases);
      openLevel(Number.isInteger(saved.index) && levels[saved.index]?saved.index:0);
      if(params.get("start")==="1" && !project)showStart();

    }catch{
      $("title").textContent="Couldn’t load the chapter";
      $("reload").hidden=false;
      $("reload").onclick=()=>location.reload();
    }
  }
  start();
})();
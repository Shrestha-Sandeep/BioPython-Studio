"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const builder = window.BioPythonCodeBuilder;
  const titles = ["Label a specimen", "Add the channel", "Measure a segment", "Read a number", "Fix a name", "Check the length", "Recount the fields", "Build a report", "Try fresh data"];
  const targets = ["N2_P03: 6 fields", "N2_P03: 5 fields, channel GFP", "30 µm", "12.5 · float", "plate03: 4 fields", "Length 6 + the help text for len", "18", "N2_P03 | 5 fields | 12.0 um | channel GFP", "WT_R23 / 7 fields / 17.0 um / GFP"];
  const hints = [
    "An f before a string lets Python replace names inside braces with their values.",
    "Put the field count before the word fields. The channel name belongs at the end.",
    "Divide pixels by pixels per micrometre. The pixel units cancel.",
    "float converts numeric text. The __name__ attribute gives the name of a type.",
    "Python needs the exact name from the inputs, including the underscore.",
    "Read __doc__ on the function itself. Call len on the sample ID.",
    "Start with the current count each time the program runs.",
    "Convert width to micrometres first. Then get the name of its type and format the summary.",
    "Start with the new variable names. Work out the units before formatting the line."
  ];
  const tips = [
    ["Put the specimen first. Use braces to insert each variable into the label.", "Use the function that displays a value on screen."],
    ["Each name goes inside braces. Check which value belongs after channel."],
    ["Divide the length in pixels by the number of pixels in one micrometre."],
    ["Choose the conversion that keeps the decimal part.", "The task needs the name of the type as text."],
    ["The input is plate_id. The underscore is part of the name."],
    ["The documentation is stored on the function.", "Count the characters in sample_id."],
    ["Each unit contributes current_count fields. Multiply by the number of units."]
  ];
  const slot = (question,answer,...others) => ({question,answer,options:[answer,...others]});
  const extra = {
    4:{template:'result = f"{{{0}}}: {field_count} fields"',slots:[slot("Which name fixes the label?", "plate_id","plateid","plate_ID")]},
    5:{template:"documentation_line = {{0}}\nsample_length = {{1}}",slots:[
      slot("Get the built-in help text.", "len.__doc__","len(sample_id)","'len.__doc__'"),
      slot("Count the characters.", "len(sample_id)","len('sample_id')","sample_id")]},
    6:{template:"current_total = {{0}}",slots:[slot("Which expression works on new counts?", "current_count * multiplier","18","current_count + multiplier")]}
  };
  const printNames = {0:"report",7:"summary",8:"report_line"};
  const saveKey = "biopython.quest.preview.1";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(saveKey)) || {}; } catch {}
  const records = saved.records || {};
  let sound = !!saved.sound;
  let index = 0, levels, level, puzzle, record, state, audio, worker, running = false, seq = 0;
  function save() {
    try { localStorage.setItem(saveKey,JSON.stringify({records,index,sound})); } catch {}
  }
  function chime(success) {
    if (!sound || !window.AudioContext) return;
    audio ||= new AudioContext();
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
    $("level").textContent="Challenge "+(index+1)+" of "+levels.length;
  }
  function openLevel(n) {
    if (running) return;
    $("panel").close();
    index=n;
    const goal=levels[n];
    level=goal.phases[n===8?"prove":"apply"];
    puzzle=builder.catalog[goal.id+":apply"] || extra[n];
    record=records[n] ||= {answers:[],draft:"",typed:!puzzle};
    if(puzzle) {
      record.answers=builder.clean(puzzle,record.answers);
      if(record.status && !record.typed)record.answers.fill(null);
    }
    $("finish").hidden=true;
    $("play").hidden=false;
    $("title").textContent=titles[n];
    $("target").textContent=targets[n];
    $("inputs").replaceChildren();
    for(const [name,value] of Object.entries(level.preview_inputs)){
      const line=document.createElement("span"), val=document.createElement("b");
      val.textContent=JSON.stringify(value);
      line.append(name+" = ",val);
      $("inputs").append(line);
    }
    $("code").value=record.draft;
    state="play";
    save();render();
    $("title").focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function render() {
    updateProgress();
    drawBuddy(state==="pass");
    $("feedback").hidden=state==="play";
    $("mission").hidden=state==="pass";
    $("help").hidden=state==="pass" || running;
    $("action").hidden=false;
    $("action").disabled=running;
    $("map").disabled=running;
    $("choices").replaceChildren();
    if (state==="pass") {
      $("action").textContent=index===8?"See results →":"Next challenge →";
      return;
    }
    $("code").hidden=!record.typed;
    $("code").readOnly=running;
    $("program").hidden=record.typed;
    $("action").textContent=running?"Checking with Python…":"Run & check";
    if(record.typed){
      $("prompt").textContent=index===0?"Build the label in report and print it.":level.description;
      return;
    }
    const step=record.answers.indexOf(null);
    const assembled=builder.assemble(puzzle,record.answers,true);
    $("program").replaceChildren();
    const visibleCode=step<0 ? assembled : assembled.split("\n").slice(0,assembled.split("\n").findIndex(line=>line.includes("___"))+1).join("\n");
    const parts=visibleCode.split("___");
    parts.forEach((part,i)=>{
      if(i) {
        const blank=document.createElement("mark");
        blank.textContent=i===1?"?":"…";
        $("program").append(blank);
      }
      $("program").append(part);
    });
    if(step<0){
      $("prompt").textContent="Ready to run?";
      
      return;
    }
    $("prompt").textContent=index===0?(step===0?"Which expression builds this label?":"Which function displays the label?"):puzzle.slots[step].question;
    $("action").hidden=true;
    builder.options(puzzle,step,levels[index].id).forEach((value,i)=>{
      const choice=actionButton($("choices"),value,()=>{
        if(value!==puzzle.slots[step].answer){
          record.assisted=true;
          feedback("Try again",tips[index][step],false);
          save();render();
          $("feedback").scrollIntoView({block:"nearest"});
          return;
        }
        record.answers[step]=value;
        state="play";save();render();
        $("prompt").focus({preventScroll:true});
      });
      choice.dataset.key="ABC"[i];
    });
  }
  function feedback(title,reason,pass,printed=""){
    state=pass?"pass":"retry";
    $("feedback").className=pass?"pass":"retry";
    $("verdict").textContent=title;
    $("reason").textContent=reason;
    $("output").hidden=!printed;
    $("output").textContent=printed;
    chime(pass);
  }
  function runPython(code) {
    return new Promise((resolve,reject)=>{
      const id=++seq;
      const fail=()=>{
        clearTimeout(timer);
        worker?.terminate();worker=null;
        reject(new Error("Python couldn’t finish. Check your connection or your code and try again."));
      };
      const timer=setTimeout(fail,45000);
      try {
        worker ||= new Worker("./src/p01-worker.mjs",{type:"module"});
        worker.onerror=fail;
        worker.onmessage=({data})=>{
          if(data.id!==id)return;
          if(!data.ok)return fail();
          clearTimeout(timer);
          resolve(data.results);
        };
        worker.postMessage({id,type:"check",code,cases:level.public_checks});
      } catch {fail();}
    });
  }
  async function check() {
    const code=record.typed?record.draft:builder.assemble(puzzle,record.answers);
    if(!code?.trim()){feedback("Your turn","Type your Python code first.",false);render();return;}
    $("code").blur();
    running=true;state="play";render();
    try{
      const results=await runPython(code);
      const bad=results.findIndex(item=>item.traceback || item.checks.some(c=>!c.passed));
      if(bad>=0){
        const result=results[bad], printed=result.stdout.trim();
        const error=result.traceback?.trim().split("\n").pop();
        const variable=result.checks.find(c=>!c.passed)?.error?.match(/NameError: name '(\w+)'/)?.[1];
        let message=error || (bad>0?"The example worked. Use the supplied variables so your code also works on a different specimen.":level.practice_feedback?.check || hints[index]);
        if(variable)message=(printed?"You printed “"+printed.slice(0,90)+"”. ":"")+"Store the result in "+variable+" and try again.";
        if(index===0 && printed==="N2_P03 : 6" && variable==="report")message="You printed the ID and count. Build report with the colon next to the ID and add the word fields.";
        feedback("One more step",message,false);
      }else if(results.length!==level.public_checks.length){
        throw Error("The checks stopped early. Run again.");
      }else{
        const missingPrint=printNames[index] && results.some((result,i)=>{
          const v=level.public_checks[i].inputs;
          const expected=index===0?v.specimen+": "+v.fields+" fields":index===7?
            [v.specimen_id,v.field_count+" fields",(v.width_pixels/v.pixels_per_um).toFixed(1)+" um","channel "+v.channel_name].join(" | "):
            [v.record_id,v.field_total+" fields",Number.isInteger(v.span_px/v.px_per_um)?(v.span_px/v.px_per_um).toFixed(1)+" um":v.span_px/v.px_per_um+" um",v.stain].join(" / ");
          return !result.stdout.split(/\r?\n/).includes(expected);
        });
        if(missingPrint){
          feedback("Almost there","The stored value passed. Print "+printNames[index]+" to display it.",false);
        }else{
          const guided=record.assisted || !record.typed;
          if(record.status!=="passed")record.status=guided?"guided":"passed";
          feedback("✓ Correct!",(guided?"Guided practice":"Independent practice")+" · Passed "+results.length+" input sets.",true,results[0].stdout.trim().slice(0,240) || targets[index]);
        }
      }
    }catch(error){feedback("Try again",error.message,false);}
    finally{
      running=false;save();render();
      $("action").focus({preventScroll:true});
      $("feedback").scrollIntoView({block:"center"});
    }
  }
  function sheet(title) {
    $("heading").textContent=title;
    $("options").replaceChildren();
    if(!$("panel").open)$("panel").showModal();
    return $("options");
  }
  function showMap(){
    if(running || !levels)return;
    const list=sheet("Python foundations");
    titles.forEach((name,n)=>{
      const status=records[n]?.status;
      const badge=status==="passed"?"✓ ":status==="guided"?"✓ Guided · ":"";
      const item=actionButton(list,(n+1)+". "+badge+name,()=>openLevel(n));
      if(status)item.className=status==="guided"?"assisted":"passed";
    });
  }
  function summary(){
    $("play").hidden=true;
    $("finish").hidden=false;
    const completed=levels.filter((g,n)=>records[n]?.status).length;
    const guided=levels.filter((g,n)=>records[n]?.status==="guided").length;
    $("title").textContent=completed+" of 9 passed";
    $("level").textContent="Chapter results";
    const line=document.createElement("p");
    line.textContent=(completed-guided)+" independent · "+guided+" guided";
    $("finish").replaceChildren(line);
    const next=levels.findIndex((g,n)=>!records[n]?.status);
    const review=levels.findIndex((g,n)=>records[n]?.status==="guided");
    if(next>=0)actionButton($("finish"),"Continue practice →",()=>openLevel(next));
    else if(review>=0)actionButton($("finish"),"Try without hints →",()=>{
      records[review]={answers:[],draft:records[review].draft,typed:true,status:"guided"};
      openLevel(review);
    });
    else actionButton($("finish"),"Choose a challenge",showMap);
  }
  function positionActions(){
    const view=window.visualViewport;
    const inset=view && view.scale<=1.01 ? document.documentElement.clientHeight-view.height-view.offsetTop : 0;
    const typing=document.activeElement===$("code") && inset>90;
    document.body.classList.toggle("typing",typing);
    document.body.style.setProperty("--covered",typing ? Math.round(inset)+"px":"0px");
  }
  window.visualViewport?.addEventListener("resize",positionActions);
  window.visualViewport?.addEventListener("scroll",positionActions);
  $("code").onfocus=positionActions;
  $("code").onblur=positionActions;
  $("actions").onpointerdown=event=>{
    if(document.body.classList.contains("typing"))event.preventDefault();
  };
  $("code").oninput=()=>{
    record.draft=$("code").value;
    if(state==="retry"){state="play";$("feedback").hidden=true;}
    save();
  };
  $("help").onclick=()=>{
    const options=sheet("Need a hand?");
    if(puzzle && !record.typed && record.answers.some(Boolean))actionButton(options,"Restart this puzzle",()=>{
      record.answers=builder.clean(puzzle,[]);state="play";$("panel").close();save();render();
    });
    actionButton(options,"Give me a hint",()=>{
      record.assisted=true;save();
      const p=document.createElement("p");p.textContent=hints[index];
      options.replaceChildren(p);
      actionButton(options,"Back to challenge",()=>$("panel").close());
    });
    if(index!==8)actionButton(options,"▶ Watch chapter example",()=>{
      $("panel").close();
      record.assisted=true;save();
      const player=window.BioPythonExamples;
      if(player?.list().length)player.open(player.list()[0].id,$("help"));
      else {feedback("Video unavailable",hints[index],false);render();}
    });
    if(puzzle)actionButton(options,record.typed?"Build with taps":"Write my own code",()=>{
      if(!record.typed && record.answers.some(Boolean))record.assisted=true;
      record.typed=!record.typed;
      $("panel").close();state="play";save();render();
      if(record.typed)$("code").focus();
    });
    if(index<8)actionButton(options,"Skip for now",()=>openLevel(index+1));
  };
  $("action").onclick=()=>{
    if(running)return;
    if(state==="pass")index===8?summary():openLevel(index+1);
    else check();
  };
  $("map").onclick=showMap;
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
      const response=await fetch("./content/p01/lesson.json");
      if(!response.ok)throw Error();
      const chapter=await response.json();
      levels=[...chapter.goals,chapter.capstone,chapter.review];
      openLevel(Number.isInteger(saved.index) && levels[saved.index]?saved.index:0);
    }catch{
      $("title").textContent="Couldn’t load the chapter";
      $("reload").hidden=false;
      $("reload").onclick=()=>location.reload();
    }
  }
  start();
})();
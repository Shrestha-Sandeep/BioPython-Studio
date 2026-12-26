"use strict";
(() => {
  const panel=document.createElement("dialog");
  panel.className="bps-tutor";
  panel.setAttribute("aria-labelledby","bps-tutor-title");
  panel.innerHTML=`
    <div class="tutor-heading"><h2 id="bps-tutor-title">Ask AI</h2><button type="button" data-close aria-label="Close Ask AI">×</button></div>
    <label>What do you need?
      <select data-mode>
        <option>Give me a hint</option><option>Explain this error</option>
        <option>Help me read my result</option><option>Ask a question</option>
      </select>
    </label>
    <label>Question <input data-question maxlength="600" placeholder="Optional detail"></label>
    <div class="tutor-choices">
      <label data-code-row><input type="checkbox" data-code> Include my code</label>
      <label data-result-row><input type="checkbox" data-result> Include the last error or result</label>
    </div>
    <label>Review the text before sharing
      <textarea data-prompt rows="6" maxlength="6500"></textarea>
    </label>
    <p data-availability>Copy the text and paste it into ChatGPT. Review it for private data first.</p>
    <form data-native hidden>
      <label data-access-code>Tutor access code <input type="password" maxlength="256" autocomplete="off"></label>
      <button type="submit">Send to AI</button>
    </form>
    <div class="tutor-actions">
      <button type="button" data-copy>Copy text</button>
      <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT ↗</a>
    </div>
    <p role="status" data-status></p>
    <div data-answer hidden aria-live="polite"></div>`;
  document.body.append(panel);
  const get=selector=>panel.querySelector(selector);
  const mode=get("[data-mode]"),question=get("[data-question]"),prompt=get("[data-prompt]");
  const includeCode=get("[data-code]"),includeResult=get("[data-result]");
  const form=get("[data-native]"),answer=get("[data-answer]"),status=get("[data-status]");
  let context={}, request, visit=0, requiresCode=true;
  function rebuild() {
    prompt.value=[
      "Act as a BioPython Studio Python tutor. Explain in plain language and give one next step. Leave me to write the solution. Only the app's Run & check can verify my code.",
      "Lesson: "+(context.title || "BioPython Studio").slice(0,200),
      context.task && "Exercise: "+context.task.slice(0,1200),
      "Help requested: "+mode.value,
      question.value.trim() && "My question: "+question.value.trim(),
      includeCode.checked && "My Python draft:\n"+String(context.code||"").slice(0,2200),
      includeResult.checked && "Last error or result:\n"+String(context.result||"").slice(0,1700)
    ].filter(Boolean).join("\n\n");
  }
  for(const field of [mode,question,includeCode,includeResult])field.addEventListener("input",rebuild);
  get("[data-close]").onclick=()=>panel.close();
  panel.addEventListener("close",()=>{request?.abort();visit++;form.reset();});
  get("[data-copy]").onclick=async()=>{
    try {
      await navigator.clipboard.writeText(prompt.value);
      context.onHelp?.();
      status.textContent="Copied. Open ChatGPT and paste the text.";
    } catch {
      prompt.focus();
      prompt.select();
      status.textContent="Copy the selected text, then paste it into ChatGPT.";
    }
  };
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!prompt.value.trim() || (requiresCode && !form.querySelector("input").value)){
      status.textContent=requiresCode?"Enter the access code and a question.":"Enter a question.";return;
    }
    const current=visit;
    request=new AbortController();
    const submit=form.querySelector("button");
    submit.disabled=true;
    answer.hidden=true;
    status.textContent="Waiting for the tutor…";
    try {
      const response=await fetch("./api/tutor",{
        method:"POST",
        headers:{"Content-Type":"application/json",...(requiresCode?{"X-Tutor-Access":form.querySelector("input").value}:{})},
        body:JSON.stringify({prompt:prompt.value}),signal:request.signal
      });
      const result=await response.json();
      if(visit!==current)return;
      if(!response.ok)throw Error(result.error||"The tutor is unavailable.");
      context.onHelp?.();
      answer.textContent=result.answer;
      answer.hidden=false;
      status.textContent="";
    } catch(error) {
      if(visit===current)status.textContent=error.message||"Try again or open ChatGPT.";
    } finally {submit.disabled=false;}
  });
  const studio=()=>{
    const s=window.BioPythonArcadeCourse?.snapshot();
    return {
      title:s?.goal?.title,task:s?.goal?.phases?.[s.phase]?.description,
      code:window.BioPythonStudioBridge?.readCode(),result:s?.output,failed:s?.outputFailed,
      onHelp:()=>window.BioPythonArcadeCourse?.markHelp()
    };
  };
  document.getElementById("studio-ask-ai")?.addEventListener("click",()=>window.BioPythonTutor.open(studio()));
  document.getElementById("exopher-ask-ai")?.addEventListener("click",()=>{
    const read=id=>document.getElementById(id);
    const detail=read("failure-detail");
    window.BioPythonTutor.open({title:read("title").textContent,task:read("task").textContent,
      code:read("code").value,failed:!detail.hidden,
      result:detail.hidden?(read("feedback").hidden?"":read("feedback").textContent):detail.textContent});
  });
  window.BioPythonTutor={
    studio,
    async open(next={}) {
      context=next;
      const current=++visit;
      mode.selectedIndex=next.failed?1:0;
      question.value="";
      includeCode.checked=includeResult.checked=false;
      get("[data-code-row]").hidden=!next.code;
      get("[data-result-row]").hidden=!next.result;
      status.textContent=answer.textContent="";
      answer.hidden=form.hidden=true;
      requiresCode=true;
      get("[data-access-code]").hidden=false;
      get("[data-availability]").textContent="Copy the text and paste it into ChatGPT. Review it for private data first.";
      rebuild();
      panel.showModal();
      try{
        const response=await fetch("./api/tutor",{signal:AbortSignal.timeout(4000)});
        const availability=response.ok?await response.json():{};
        if(availability.enabled && current===visit){
          requiresCode=availability.requiresCode!==false;
          get("[data-access-code]").hidden=!requiresCode;
          form.hidden=false;
          get("[data-availability]").textContent="Only the text above is sent to the AI provider when you press Send. Review it for private data first.";
        }
      } catch { /* The ChatGPT handoff stays available. */ }
    }
  };
})();

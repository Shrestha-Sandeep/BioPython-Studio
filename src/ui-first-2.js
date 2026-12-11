/* Minimal UI layer: view selection and step navigation only.
 * The lesson, runner, files, checks and saved progress remain owned by the course adapter.
 */
"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const body = document.body;
  const KEY = "biopython.ui-first-2.v1";
  const phases = ["learn", "apply", "prove"];
  const stageLabels = {Python:"Python", Microscopy:"Images", NGS:"Sequences", ML:"Models", Advanced:"Research"};
  let view = "learn";
  let mobilePane = "code";
  let current = null;
  let lastTask = null;
  let skin = "studio";
  let sound = false;
  let audioContext;
  let arcadeScreen = "start";
  let openArcadeOnLoad = new URLSearchParams(location.search).get("arcade") === "1";
  let firstStep = 0;
  let completedAction = false;
  const firstSteps = [
    ["Predict", "Read the script. What will it print?"],
    ["Run", "Run the script and compare the result with your prediction."],
    ["Change", "Change the value of fields to 8. Run again and see what changed."],
    ["Try it yourself", "Use specimen and fields to create report in the format ID: N fields. Then print report."],
    ["Check", "Check whether your report works when the specimen and field count change."]
  ];

  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) {
      skin = saved.skin === "arcade" ? "arcade" : "studio";
      sound = saved.sound === true;
    }
    if (saved && ["learn", "explore"].includes(saved.view)) view = saved.view;
    if (saved && ["code", "image", "result"].includes(saved.mobilePane)) mobilePane = saved.mobilePane;
  } catch { /* Storage is optional. */ }

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({view, mobilePane, skin, sound})); }
    catch { /* Users can still navigate without persistence. */ }
  };
  function refreshEditor() {
    requestAnimationFrame(() => {
      const cm = document.querySelector(".CodeMirror")?.CodeMirror;
      if (cm) cm.refresh();
      window.dispatchEvent(new Event("resize"));
    });
  }
  function setTitle() {
    const stage = current?.stage || document.querySelector('[data-stage][aria-current="page"]')?.dataset.stage || "Python";
    $("top-section").textContent = stageLabels[stage] || "Python";
    $("page-title").textContent = view === "learn" ? (current?.title || "Python") :
      (stage === "Microscopy" || stage === "Advanced" ? "Images" : "Code");
  }
  function setMobilePane(next, persist = true) {
    if (!["code", "image", "result"].includes(next)) return;
    if (next === "image" && $("image-panel").hidden) next = "code";
    mobilePane = next;
    body.dataset.mobilePane = next;
    document.querySelectorAll("[data-mobile-target]").forEach(button => {
      const active = button.dataset.mobileTarget === next;
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    if (persist) save();
    refreshEditor();
  }
  function syncMobileViews() {
    const available = !$("image-panel").hidden;
    $("mobile-pane-image").hidden = !available;
    if (!available && mobilePane === "image") setMobilePane("code");
    else setMobilePane(mobilePane, false);
  }
  function updateRuntime() {
    const text = document.querySelector(".runtime-state")?.textContent || "";
    body.classList.toggle("runtime-warning", /\b(loading|running|unavailable|error|failed|blocked|cannot)\b/i.test(text));
  }
  function closeNav() {
    $("sidebar").classList.remove("open");
    $("nav-toggle").setAttribute("aria-expanded", "false");
  }
  function setView(next) {
    if (!["learn", "explore"].includes(next)) return;
    view = next;
    body.dataset.uiView = next;
    $("view-learn").setAttribute("aria-pressed", String(next === "learn"));
    $("view-explore").setAttribute("aria-pressed", String(next === "explore"));
    if (next === "learn") {
      if ($("focus-toggle").getAttribute("aria-pressed") === "true") $("focus-toggle").click();
      if ($("reference-toggle").getAttribute("aria-expanded") === "true") $("reference-toggle").click();
      body.classList.remove("nav-collapsed");
      window.BioPythonStudioBridge?.expandLesson?.(true);
      // The measurements/histogram tabs are deliberately Explore-only.
      if ($("result-output").getAttribute("aria-selected") !== "true") $("result-output").click();
    }
    closeNav();
    setTitle();
    updateRuntime();
    syncMobileViews();
    renderFirstExercise();
    save();
    refreshEditor();
  }
  function prepareSound() {
    if (!sound || !window.AudioContext) return;
    try {
      audioContext ??= new AudioContext();
      if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    } catch { /* Visual feedback remains available. */ }
  }
  function playFeedback(passed) {
    if (!sound || audioContext?.state !== "running") return;
    const chime = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const now = audioContext.currentTime;
    chime.frequency.setValueAtTime(passed ? 523 : 330, now);
    chime.frequency.setValueAtTime(passed ? 784 : 250, now + 0.1);
    volume.gain.setValueAtTime(0.07, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    chime.connect(volume).connect(audioContext.destination);
    chime.start(now);
    chime.stop(now + 0.25);
  }
  function renderFirstExercise() {
    const visible = view === "learn" && current?.chapterId === "P01" &&
      current.goalIndex === 0 && current.phase !== "prove";
    $("first-exercise").hidden = !visible;
    body.classList.toggle("first-exercise-active", visible);
    const arcade = visible && skin === "arcade";
    if (arcade) body.dataset.arcadeScreen = arcadeScreen;
    else delete body.dataset.arcadeScreen;
    $("exercise-skin").hidden = !current || view !== "learn";
    $("exercise-skin").value = skin;
    $("exercise-sound").hidden = !visible;
    $("exercise-sound").textContent = sound ? "Sound on" : "Sound off";
    $("exercise-sound").setAttribute("aria-pressed", String(sound));
    $("arcade-progress").hidden = !arcade;
    $("arcade-progress").value = firstStep + 1;
    if (!visible) return;

    const [title, instruction] = firstSteps[firstStep];
    $("first-exercise-step").textContent = "Step " + (firstStep + 1) + " of " + firstSteps.length + " · " + title;
    $("first-exercise-action").textContent = instruction;
    $("first-exercise-back").disabled = firstStep === 0;
    $("first-exercise-why").hidden = firstStep > 2;
    $("first-exercise-hint").hidden = firstStep < 3;
    $("first-exercise-transfer").hidden = firstStep !== 4 || !completedAction;
    const runStep = firstStep === 1 || firstStep === 2;
    const action = firstStep === 4 ? $("p01-check") : $("run-button");
    const next = $("first-exercise-next");
    next.textContent = firstStep === 4 ? (completedAction ? "Next task" : "Check my work") :
      runStep && !completedAction ? "Run code" : "Next step";
    if (arcade && arcadeScreen === "start") next.textContent = "Start";
    if (arcade && arcadeScreen === "result") next.textContent = completedAction ? "Next" : "Try again";
    next.disabled = (!arcade || arcadeScreen === "editor") && (runStep || firstStep === 4) && !completedAction && action.disabled;
  }
  function showFirstStep(step) {
    arcadeScreen = "start";
    firstStep = step;
    completedAction = false;
    $("first-exercise-feedback").hidden = true;
    $("first-exercise-hint-note").hidden = true;
    $("first-exercise-hint").setAttribute("aria-expanded", "false");
    $("first-exercise-hint").textContent = "Show hint";
    $("first-exercise-why").open = false;
    const phase = step < 3 ? "learn" : "apply";
    try { localStorage.setItem(KEY + ".p01-first-step", String(step)); }
    catch { /* Navigation still works without storage. */ }
    if (current.phase !== phase) $("tab-" + phase).click();
    setMobilePane("code");
    renderFirstExercise();
    $("first-exercise-step").focus({preventScroll:true});
  }
  function syncProgress() {
    const holder = $("guided-nav");
    const ready = !!current && !!$("p01-goal-select");
    holder.hidden = !ready;
    if (!ready) return;
    const index = current.goalIndex + 1;
    const total = current.goalCount;
    $("guided-position").textContent = "Task " + index + " / " + total;
    $("guided-back").disabled = index === 1 && current.phase === "learn";
    $("guided-next").disabled = index === total && current.phase === "prove";
  }
  function onLessonChange(event) {
    const next = event.detail;
    if (!next || typeof next.title !== "string") return;
    const task = next.chapterId + ":" + next.goalIndex + ":" + next.phase;
    current = next;
    if (next.chapterId === "P01" && next.goalIndex === 0 && task !== lastTask) {
      let savedStep;
      try { savedStep = parseInt(localStorage.getItem(KEY + ".p01-first-step"), 10); }
      catch { /* Use the phase's initial step. */ }
      arcadeScreen = "start";
      firstStep = next.phase === "apply"
        ? (savedStep === 4 ? 4 : 3)
        : ([0, 1, 2].includes(savedStep) ? savedStep : 0);
      completedAction = false;
      $("first-exercise-feedback").hidden = true;
      $("first-exercise-hint-note").hidden = true;
    }
    renderFirstExercise();
    setTitle();
    syncProgress();
    syncMobileViews();
    // Every new phase/task starts with its code, not the previous phase's output.
    if (lastTask && lastTask !== task && view === "learn") setMobilePane("code");
    lastTask = task;
    if (openArcadeOnLoad) {
      openArcadeOnLoad = false;
      queueMicrotask(() => {
        setView("learn");
        $("exercise-skin").value = "arcade";
        $("exercise-skin").dispatchEvent(new Event("change"));
      });
    }
  }
  function move(direction) {
    if (!current || !["learn", "apply", "prove"].includes(current.phase)) return;
    const i = phases.indexOf(current.phase);
    const next = i + direction;
    if (next >= 0 && next < phases.length) {
      document.querySelector('[data-phase="' + phases[next] + '"]')?.click();
      return;
    }
    const select = $("p01-goal-select");
    if (!select) return;
    const goal = current.goalIndex + direction;
    if (goal < 0 || goal >= current.goalCount) return;
    select.value = String(goal);
    select.dispatchEvent(new Event("change", {bubbles:true}));
    if (direction < 0) document.querySelector('[data-phase="prove"]')?.click();
  }

  $("first-exercise-back").addEventListener("click", () => showFirstStep(firstStep - 1));
  $("first-exercise-hint").addEventListener("click", () => {
    const button = $("first-exercise-hint");
    const open = button.getAttribute("aria-expanded") === "false";
    if (open && $("p01-hint-text").hidden) $("p01-hint").click();
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? "Hide hint" : "Show hint";
    $("first-exercise-hint-note").textContent = $("p01-hint-text").textContent;
    $("first-exercise-hint-note").hidden = !open;
  });
  $("first-exercise-transfer").addEventListener("click", () => {
    $("tab-prove").click();
    $("tab-prove").focus();
  });
  $("exercise-skin").addEventListener("change", event => {
    skin = event.target.value;
    if (skin === "arcade" && current?.chapterId !== "P01") {
      document.querySelector('[data-stage="Python"]')?.click();
      const chapter = $("bps-chapter-select");
      if (chapter && chapter.value !== "P01") {
        chapter.value = "P01";
        chapter.dispatchEvent(new Event("change", {bubbles:true}));
      }
    }
    if (skin === "arcade" && current?.chapterId === "P01" &&
        (current.goalIndex !== 0 || current.phase === "prove")) {
      const goal = $("p01-goal-select");
      goal.value = "0";
      goal.dispatchEvent(new Event("change", {bubbles:true}));
    }
    arcadeScreen = "start";
    save();
    renderFirstExercise();
    refreshEditor();
  });
  $("exercise-sound").addEventListener("click", () => {
    sound = !sound;
    prepareSound();
    save();
    renderFirstExercise();
  });
  $("first-exercise-next").addEventListener("click", () => {
    prepareSound();
    if (skin === "arcade" && (arcadeScreen === "start" || (arcadeScreen === "result" && !completedAction))) {
      arcadeScreen = "editor";
      renderFirstExercise();
      refreshEditor();
      return;
    }
    if ((firstStep === 1 || firstStep === 2) && !completedAction) {
      $("run-button").click();
    } else if (firstStep === 4) {
      if (completedAction) {
        const select = $("p01-goal-select");
        select.value = String(current.goalIndex + 1);
        select.dispatchEvent(new Event("change", {bubbles:true}));
        $("page-title").setAttribute("tabindex", "-1");
        $("page-title").focus();
      } else {
        $("p01-check").click();
        if (window.matchMedia("(max-width:720px)").matches) setMobilePane("result");
      }
    } else showFirstStep(firstStep + 1);
  });
  document.addEventListener("bps:exercise-result", event => {
    if ($("first-exercise").hidden) return;
    const expected = firstStep === 4 ? "check" : [1, 2].includes(firstStep) ? "run" : "";
    if (event.detail.action !== expected) return;
    const feedback = $("first-exercise-feedback");
    completedAction = event.detail.passed;
    if (!completedAction) {
      feedback.textContent = "Couldn’t pass this step. Open Result for feedback, then try again.";
    } else if (expected === "check") {
      feedback.textContent = "Correct. Your report works with both test inputs.";
    } else {
      const expectedOutput = firstStep === 1 ? "N2_P03 6" : "N2_P03 8";
      completedAction = event.detail.stdout.trim() === expectedOutput;
      feedback.textContent = completedAction
        ? "Correct. Your output matches " + expectedOutput + "."
        : "The code ran, but the result doesn’t match yet. The expected output is " + expectedOutput + ".";
    }
    feedback.dataset.tone = completedAction ? "correct" : expected === "run" && !event.detail.passed ? "error" : "retry";
    feedback.hidden = false;
    arcadeScreen = "result";
    playFeedback(completedAction);
    renderFirstExercise();
    if (skin === "arcade") $("first-exercise-next").focus({preventScroll:true});
  });
  const firstExerciseObserver = new MutationObserver(renderFirstExercise);
  firstExerciseObserver.observe($("run-button"), {attributes:true, attributeFilter:["disabled"]});

  $("view-learn").addEventListener("click", () => setView("learn"));
  $("view-explore").addEventListener("click", () => setView("explore"));
  $("guided-back").addEventListener("click", () => move(-1));
  $("guided-next").addEventListener("click", () => move(1));

  document.querySelectorAll("[data-mobile-target]").forEach(button => {
    button.addEventListener("click", () => setMobilePane(button.dataset.mobileTarget));
    button.addEventListener("keydown", event => {
      if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
      const enabled = [...document.querySelectorAll("[data-mobile-target]:not([hidden])")];
      let index = enabled.indexOf(button);
      if (event.key === "Home") index = 0;
      else if (event.key === "End") index = enabled.length - 1;
      else index = (index + (event.key === "ArrowRight" ? 1 : enabled.length - 1)) % enabled.length;
      event.preventDefault();
      enabled[index]?.focus();
      enabled[index]?.click();
    });
  });
  // Existing runner remains unchanged. On a small display show its output after Run.
  $("run-button").addEventListener("click", () => {
    if (window.matchMedia("(max-width:720px)").matches) setMobilePane("result");
  });
  $("nav-toggle").addEventListener("click", () => {
    if (window.matchMedia("(min-width:721px)").matches && view === "learn") {
      body.classList.toggle("nav-collapsed");
      $("nav-toggle").setAttribute("aria-expanded", String(!body.classList.contains("nav-collapsed")));
      refreshEditor();
    }
  });
  document.querySelectorAll("[data-stage]").forEach(button => button.addEventListener("click", () => {
    if (view === "learn") body.classList.remove("nav-collapsed");
    closeNav();
    requestAnimationFrame(syncMobileViews);
  }));
  const imageObserver = new MutationObserver(syncMobileViews);
  imageObserver.observe($("image-panel"), {attributes:true,attributeFilter:["hidden"]});
  const statusNode = document.querySelector(".runtime-state");
  if (statusNode) new MutationObserver(updateRuntime).observe(statusNode, {childList:true,subtree:true,characterData:true});
  document.addEventListener("bps:lesson-change", onLessonChange);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && window.matchMedia("(min-width:721px)").matches) {
      closeNav();
    }
  });

  const viewport = window.visualViewport;
  if (viewport) {
    const positionArcadeButton = () => {
      // Fixed buttons use the layout viewport, which may extend behind the keyboard.
      const covered = viewport.scale > 1.01 ? 0 : Math.max(0,
        document.documentElement.clientHeight - viewport.height - viewport.offsetTop);
      body.style.setProperty("--arcade-viewport-bottom", Math.round(covered) + "px");
    };
    viewport.addEventListener("resize", positionArcadeButton);
    viewport.addEventListener("scroll", positionArcadeButton);
    window.addEventListener("resize", positionArcadeButton);
    positionArcadeButton();
  } else {
    body.classList.add("arcade-inline-button");
  }

  setView(view);
  setMobilePane(mobilePane, false);
  syncProgress();
  updateRuntime();
})();

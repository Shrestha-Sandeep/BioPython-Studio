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
  let skin = "arcade";
  let skinChosen = false;
  let sound = false;
  let audioContext;
  let courseOutcome = "";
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
      skinChosen = saved.skinChosen === true;
      if (skinChosen && saved.skin === "studio") skin = "studio";
      sound = saved.sound === true;
    }
    if (saved && ["learn", "explore"].includes(saved.view)) view = saved.view;
    if (saved && ["code", "image", "result"].includes(saved.mobilePane)) mobilePane = saved.mobilePane;
  } catch { /* Storage is optional. */ }

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({view, mobilePane, skin, skinChosen, sound})); }
    catch { /* Users can still navigate without persistence. */ }
  };
  let refreshPending = false;
  function refreshEditor() {
    if (refreshPending) return;
    refreshPending = true;
    requestAnimationFrame(() => {
      refreshPending = false;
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
    enterArcadePractice();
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
  function courseArcadeActive() {
    return new URLSearchParams(location.search).get("legacyArcade") === "1" && skin === "arcade" && view === "learn" && !!current;
  }
  function enterArcadePractice(force = false) {
    if (courseArcadeActive() && current.phase === "learn" && current.practice && (force || !current.edited)) {
      $("tab-" + current.practice).click();
    }
  }
  function selectArcadeGoal(index) {
    const select = $("p01-goal-select");
    select.value = String(index);
    select.dispatchEvent(new Event("change", {bubbles:true}));
    $("course-arcade-title").focus();
  }
  function renderCourseArcade() {
    const active = courseArcadeActive();
    $("course-arcade").hidden = !active;
    $("arcade-controls").hidden = !active;
    body.classList.toggle("course-arcade-active", active);
    window.BioPythonStudioBridge?.setArcadeBrief(active ? current.editorBrief : "", active);
    window.BioPythonProgressive?.update(current, !active && skin === "arcade" && view === "learn" && !!current);
    if (!active) return;
    $("arcade-result-detail").hidden = !courseOutcome || courseOutcome === "empty";

    const labelChallenge = current.goalId === "P01-G01" && current.phase === "apply";
    $("course-arcade-position").textContent = "Challenge " + (current.goalIndex + 1) + " of " + current.goalCount;
    $("arcade-track").max = current.goalCount;
    $("arcade-track").value = current.goalIndex + 1;
    $("course-arcade-title").textContent = labelChallenge ? "Label a specimen" : current.title;
    $("course-arcade-task").textContent = labelChallenge
      ? "Use specimen and fields to build this label. Save it in report and print it."
      : current.description;
    $("arcade-target").hidden = !labelChallenge;
    $("arcade-target").textContent = current.labelTarget;
    $("course-arcade-inputs").hidden = !current.inputs;
    $("course-arcade-input-values").textContent = current.inputs;
    $("course-arcade-help-text").textContent = current.nudge;
    $("course-arcade-help-code").textContent = current.example;
    $("course-arcade-help-code").hidden = !current.example;
    const passed = ["passed", "assisted"].includes(courseOutcome);
    const hasNext = current.goalIndex + 1 < current.goalCount;
    const action = $("course-arcade-action");
    action.textContent = passed && hasNext ? "Next challenge →" :
      courseOutcome === "runtime" ? "Retry run" : current.checkable ? "Run & check" : "Run";
    const busy = window.BioPythonArcadeCourse?.isBusy();
    action.disabled = !!busy;
    $("course-arcade-skip").hidden = !hasNext || passed;
    $("course-arcade-skip").disabled = !!busy;
    $("course-arcade-practice").hidden = current.phase !== "learn" || !current.practice;
    $("course-arcade-practice").disabled = !!busy;
    $("course-arcade-transfer").hidden = !passed || !current.transfer;
    $("course-arcade-transfer").disabled = !!busy;
    $("course-arcade-review").hidden = current.reviewIndex < 0;
    $("course-arcade-review").disabled = !!busy;
  }
  $("arcade-result-detail").addEventListener("click", () => {
    const open = body.classList.toggle("arcade-details-open");
    $("arcade-result-detail").setAttribute("aria-expanded", String(open));
    $("arcade-result-detail").textContent = open ? "Hide run details" : "Show run details";
    if (open) $("output-panel").scrollIntoView({block:"nearest"});
  });
  $("course-arcade-action").addEventListener("click", () => {
    prepareSound();
    if (["passed", "assisted"].includes(courseOutcome) && current.goalIndex + 1 < current.goalCount) {
      selectArcadeGoal(current.goalIndex + 1);
    } else {
      (current.checkable ? $("p01-check") : $("run-button")).click();
    }
  });
  $("course-arcade-skip").addEventListener("click", () => {
    window.BioPythonArcadeCourse?.skip();
    selectArcadeGoal(current.goalIndex + 1);
  });
  $("course-arcade-practice").addEventListener("click", () => enterArcadePractice(true));
  $("course-arcade-transfer").addEventListener("click", () => $("tab-prove").click());
  $("course-arcade-review").addEventListener("click", () => selectArcadeGoal(current.reviewIndex));
  $("course-arcade-help").addEventListener("toggle", event => {
    if (event.target.open && courseArcadeActive()) window.BioPythonArcadeCourse?.markHelp();
  });
  document.addEventListener("bps:course-code-change", () => {
    if (current?.phase === "learn") current.edited = true;
    if (!courseArcadeActive() || !courseOutcome) return;
    courseOutcome = "";
    $("course-arcade-feedback").hidden = true;
    renderCourseArcade();
  });
  document.addEventListener("bps:arcade-check", event => {
    if (!courseArcadeActive()) return;
    const {outcome, advice} = event.detail;
    courseOutcome = outcome;
    body.classList.remove("arcade-details-open");
    $("arcade-result-detail").setAttribute("aria-expanded", "false");
    $("arcade-result-detail").textContent = "Show run details";
    const feedback = $("course-arcade-feedback");
    const messages = {
      passed: "Passed · your code worked on the practice inputs.",
      assisted: "Practiced with help · your code worked on the practice inputs.",
      retry: advice || "Check the first mismatch below and try again.",
      empty: "Write some Python first.",
      runtime: "Python didn’t finish. Try running it again."
    };
    feedback.textContent = messages[outcome];
    feedback.dataset.outcome = outcome;
    feedback.hidden = false;
    feedback.focus();
    if (outcome !== "runtime" && outcome !== "empty") playFeedback(["passed","assisted"].includes(outcome));
    renderCourseArcade();
  });
  function renderFirstExercise() {
    const visible = skin === "studio" && view === "learn" && current?.chapterId === "P01" &&
      current.goalIndex === 0 && current.phase !== "prove";
    $("first-exercise").hidden = !visible;
    body.classList.toggle("first-exercise-active", visible);
    $("exercise-skin").hidden = !current || view !== "learn";
    $("exercise-skin").value = skin;
    $("exercise-sound").hidden = !visible && !courseArcadeActive();
    $("exercise-sound").textContent = sound ? "Sound on" : "Sound off";
    $("exercise-sound").setAttribute("aria-pressed", String(sound));
    renderCourseArcade();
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
    next.disabled = (runStep || firstStep === 4) && !completedAction && action.disabled;
  }
  function showFirstStep(step) {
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
    if (task !== lastTask) {
      body.classList.remove("arcade-has-output");
      courseOutcome = "";
      $("course-arcade-inputs").open = false;
      $("course-arcade-feedback").hidden = true;
      $("course-arcade-help").open = false;
    }
    if (next.chapterId === "P01" && next.goalIndex === 0 && task !== lastTask) {
      let savedStep;
      try { savedStep = parseInt(localStorage.getItem(KEY + ".p01-first-step"), 10); }
      catch { /* Use the phase's initial step. */ }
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
    if (courseArcadeActive() && next.phase === "learn" && next.practice) queueMicrotask(() => {
      if (current === next) enterArcadePractice();
    });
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
    skinChosen = true;
    if (skin === "arcade") enterArcadePractice();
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
    playFeedback(completedAction);
    renderFirstExercise();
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
    if (courseArcadeActive()) body.classList.add("arcade-has-output");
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

  document.querySelector(".arcade-run-row").addEventListener("pointerdown", event => {
    if (body.hasAttribute("data-arcade-keyboard")) event.preventDefault();
  });
  $("arcade-mobile-help").addEventListener("click", () => {
    const help = $("course-arcade-help");
    help.open = true;
    help.querySelector("summary").focus();
    help.scrollIntoView({block: "center"});
  });

  const displayOptions = $("display-options");
  document.addEventListener("pointerdown", event => {
    if (displayOptions.open && !displayOptions.contains(event.target)) displayOptions.open = false;
  });
  displayOptions.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      displayOptions.open = false;
      displayOptions.querySelector("summary").focus();
    }
  });

  const viewport = window.visualViewport;
  if (viewport) {
    const positionArcadeButton = () => {
      // Fixed buttons use the layout viewport, which may extend behind the keyboard.
      const covered = viewport.scale > 1.01 ? 0 : Math.max(0,
        document.documentElement.clientHeight - viewport.height - viewport.offsetTop);
      body.toggleAttribute("data-arcade-keyboard", covered > 100 && !!document.activeElement?.closest("#code-wrapper"));
      body.style.setProperty("--arcade-viewport-bottom", Math.round(covered) + "px");
    };
    document.addEventListener("focusin", positionArcadeButton);
    document.addEventListener("focusout", () => requestAnimationFrame(positionArcadeButton));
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

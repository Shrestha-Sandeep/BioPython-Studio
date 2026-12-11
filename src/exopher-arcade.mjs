const challenges = [
  {
    id: "sum", title: "Sum the counts",
    task: "Store the total exopher count from the list counts in a variable named total.",
    example: "counts = [2, 0, 3]\nExpected total = 5",
    starter: "# Use the supplied counts list.\n",
    explanation: "Use sum() to add every number in a list. A list can hold any number of images.",
    help: "values = [1, 4]\ncombined = sum(values)",
    cases: [
      { inputs: { counts: [2, 0, 3] }, assertions: ["total == 5"] },
      { inputs: { counts: [0, 4, 1, 2] }, assertions: ["total == 7"] },
      { inputs: { counts: [] }, assertions: ["total == 0"] }
    ]
  },
  {
    id: "csv", title: "Read a CSV",
    task: "Read the supplied csv_text and store its exopher counts as integers in a list named counts. Keep the order of the rows.",
    example: "image,worm,exophers\nimg1,W01,2\nimg2,W01,0\nimg3,W02,3\n\nExpected counts = [2, 0, 3]",
    starter: "# Use the supplied csv_text string.\n",
    explanation: "Use csv.DictReader with StringIO to read CSV text. Each row gives you a value by column name. Use int() to convert the text to a number.",
    help: "import csv\nfrom io import StringIO\n\ntext = 'day,value\\nMon,4\\nTue,6'\nrows = csv.DictReader(StringIO(text))\nvalues = [int(row['value']) for row in rows]",
    cases: [
      { inputs: { csv_text: "image,worm,exophers\nimg1,W01,2\nimg2,W01,0\nimg3,W02,3\n" }, assertions: ["counts == [2, 0, 3]"] },
      { inputs: { csv_text: "exophers,image,worm\n11,img5,W03\n4,img6,W06\n" }, assertions: ["counts == [11, 4]"] }
    ]
  },
  {
    id: "group", title: "Group by worm",
    task: "The supplied rows contain counts from non-overlapping fields. Add the counts per worm and store the result in a dictionary named totals.",
    example: "rows = [{'worm': 'W01', 'exophers': 2},\n        {'worm': 'W02', 'exophers': 3},\n        {'worm': 'W01', 'exophers': 1}]\nExpected totals = {'W01': 3, 'W02': 3}",
    starter: "# Use the supplied rows list.\n",
    explanation: "Start with an empty dictionary. For each row, look up the current total for its group. Use .get(key, 0) to start a new group at zero.",
    help: "by_day = {}\nfor day, value in [('Mon', 2), ('Mon', 1)]:\n    by_day[day] = by_day.get(day, 0) + value",
    cases: [
      { inputs: { rows: [{ worm: "W01", exophers: 2 }, { worm: "W02", exophers: 3 }, { worm: "W01", exophers: 1 }] }, assertions: ["totals == {'W01': 3, 'W02': 3}"] },
      { inputs: { rows: [{ worm: "W07", exophers: 0 }, { worm: "W08", exophers: 9 }, { worm: "W08", exophers: 2 }] }, assertions: ["totals == {'W07': 0, 'W08': 11}"] }
    ]
  },
  {
    id: "transfer", title: "Build a per-worm summary",
    task: "Read csv_text and store total counts by worm in a dictionary named totals. The CSV columns may arrive in any order.",
    example: "image,worm,exophers\nimg6,W11,4\nimg7,W12,0\nimg8,W11,2\n\nExpected totals = {'W11': 6, 'W12': 0}",
    starter: "# Use csv_text to build totals.\n",
    explanation: "Read each CSV row by column name. Convert the count to an integer and add it to the running total for that worm.",
    help: "import csv\nfrom io import StringIO\n\ntext = 'day,value\\nMon,4\\nMon,2'\nby_day = {}\nfor row in csv.DictReader(StringIO(text)):\n    day = row['day']\n    by_day[day] = by_day.get(day, 0) + int(row['value'])",
    cases: [
      { inputs: { csv_text: "image,worm,exophers\nimg6,W11,4\nimg7,W12,0\nimg8,W11,2\n" }, assertions: ["totals == {'W11': 6, 'W12': 0}"] },
      { inputs: { csv_text: "worm,exophers,image\nW05,8,img9\nW03,1,img10\nW05,3,img11\n" }, assertions: ["totals == {'W05': 11, 'W03': 1}"] }
    ]
  }
];

const support = {
  sum: ["P03-G04", "Try applying one operation to the entire list."],
  csv: ["P05-G06", "Select the exophers column by its header and check the type of each value."],
  group: ["P04-G05", "Look at what happens when the same worm appears a second time."],
  transfer: ["P04-G05", "First read one row, then check whether your update accumulates or replaces the total."]
};
const reviewCases = {
  sum: [
    { inputs: { counts: [3, 5, 0, 7, 1] }, assertions: ["total == 16"] },
    { inputs: { counts: [0] }, assertions: ["total == 0"] }
  ],
  csv: [
    { inputs: { csv_text: "worm,image,exophers\nW21,img21,8\nW22,img22,0\nW22,img23,13\n" }, assertions: ["counts == [8, 0, 13]"] },
    { inputs: { csv_text: "image,exophers,worm\n" }, assertions: ["counts == []"] }
  ],
  group: [
    { inputs: { rows: [{worm:"W31",exophers:2},{worm:"W32",exophers:0},{worm:"W31",exophers:6}] }, assertions: ["totals == {'W31': 8, 'W32': 0}"] },
    { inputs: { rows: [] }, assertions: ["totals == {}"] }
  ],
  transfer: [
    { inputs: { csv_text: "exophers,worm,image\n0,W41,img41\n4,W42,img42\n7,W42,img43\n" }, assertions: ["totals == {'W41': 0, 'W42': 11}"] },
    { inputs: { csv_text: "worm,image,exophers\n" }, assertions: ["totals == {}"] }
  ]
};
for (const test of [...challenges[1].cases, ...reviewCases.csv]) {
  test.assertions.push("all(type(value) is int for value in counts)");
}

const key = "biopython.exopher-arcade.v1";
const defaults = { index: 0, skills: {} };
let state = defaults;
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (Number.isInteger(saved?.index) && saved.index >= 0 &&
      saved.index <= challenges.length && saved.skills && typeof saved.skills === "object") state = saved;
} catch { /* The path also works without local storage. */ }

const el = id => document.getElementById(id);
const inReview = () => state.review === true;
const recordFor = challenge => state.skills[challenge.id] ??= {};
const draftKey = () => inReview() ? "reviewDraft" : "draft";
const prerequisites = { group: "sum", transfer: "group" };
let helpUsed = false;
const labels = { passed: "Passed", assisted: "Practiced with help", skipped: "Skipped" };
let worker;
let pending;
let sequence = 0;
let busy = false;

function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Keep this session usable. */ }
}

function checkPython(challenge, code) {
  return new Promise((resolve, reject) => {
    try {
      if (!worker) {
        worker = new Worker("./src/p01-worker.mjs", { type: "module" });
        worker.onmessage = ({ data }) => {
          if (data?.id !== pending?.id) return;
          const operation = pending;
          pending = null;
          clearTimeout(operation.timer);
          if (data.ok) operation.resolve(data.results);
          else operation.reject(new Error("Python couldn’t finish the check. Try again."));
        };
        worker.onerror = () => {
          if (!pending) return;
          clearTimeout(pending.timer);
          pending.reject(new Error("Python couldn’t load. Check your connection and try again."));
          pending = null;
          worker.terminate();
          worker = null;
        };
      }
      const id = ++sequence;
      const timer = setTimeout(() => {
        worker.terminate();
        worker = null;
        pending = null;
        reject(new Error("The check timed out. Check for an endless loop or try again."));
      }, 45000);
      pending = { id, timer, resolve, reject };
      worker.postMessage({ id, type: "check", code, cases: inReview() ? reviewCases[challenge.id] : challenge.cases });
    } catch (error) {
      clearTimeout(pending?.timer);
      pending = null;
      worker?.terminate();
      worker = null;
      reject(error);
    }
  });
}

function render() {
  const challenge = challenges[state.index];
  el("position").textContent = challenge ? (inReview() ? "Review" : (state.index + 1) + " / " + challenges.length) : "";
  el("review").hidden = !challenges.some(skill => ["assisted","skipped","needs_review"].includes(state.skills[skill.id]?.status));
  el("challenge").hidden = !challenge;
  el("complete").hidden = !!challenge;
  el("progress").open = !challenge;
  el("skills").replaceChildren(...challenges.map((skill, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = skill.title;
    button.addEventListener("click", () => { if (!busy) openSkill(index); });
    item.append(button, " " + (labels[state.skills[skill.id]?.status] || (state.skills[skill.id]?.status === "needs_review" ? "Needs practice" : "Not checked")));
    return item;
  }));
  if (!challenge) return;
  const record = recordFor(challenge);
  helpUsed = !!record[inReview() ? "reviewHelpUsed" : "helpUsed"];
  el("title").textContent = challenge.title;
  el("task").textContent = challenge.task;
  el("example").textContent = inReview() ? "Use the supplied variable. Your solution will be checked on fresh inputs." : challenge.example;
  el("code").value = record[draftKey()] ?? challenge.starter;
  el("explanation").textContent = challenge.explanation;
  el("help-code").textContent = challenge.help;
  el("help").hidden = true;
  el("show-help").setAttribute("aria-expanded", "false");
  el("show-help").textContent = "Show me how";
  el("feedback").hidden = true;
  el("failure-detail").hidden = true;
  el("next").hidden = true;
  el("check").classList.add("primary");
  el("check").textContent = "Run & check";
  el("prerequisite").hidden = true;
  el("back-to-skill").hidden = !state.returnSkill;
  el("nudge-text").hidden = true;
  el("nudge").setAttribute("aria-expanded", "false");
  el("nudge-text").textContent = support[challenge.id][1];
}

function openSkill(index, review = false) {
  state.index = index;
  state.review = review;
  save();
  render();
  el(index === challenges.length ? "complete-title" : "title").focus();
}

function feedback(message, tone = "") {
  el("feedback").dataset.tone = tone;
  el("feedback").textContent = message;
  el("feedback").hidden = false;
}

el("code").addEventListener("input", () => {
  recordFor(challenges[state.index])[draftKey()] = el("code").value;
  el("failure-detail").hidden = true;
  el("next").hidden = true;
  el("check").classList.add("primary");
  el("feedback").hidden = true;
  save();
});


function markHelp() {
  helpUsed = true;
  recordFor(challenges[state.index])[inReview() ? "reviewHelpUsed" : "helpUsed"] = true;
  save();
}
el("nudge").addEventListener("click", () => {
  const panel = el("nudge-text");
  panel.hidden = !panel.hidden;
  el("nudge").setAttribute("aria-expanded", String(!panel.hidden));
  if (!panel.hidden) markHelp();
});
el("mobile-help").addEventListener("click", () => {
  el("code").blur();
  if (el("nudge-text").hidden) el("nudge").click();
  el("nudge").focus();
  el("nudge-text").scrollIntoView({ block: "center" });
});
el("watch").addEventListener("click", () => {
  const goal = support[challenges[state.index].id][0];
  const player = window.BioPythonExamples;
  const tutorial = player?.list().find(item => item.goals.includes(goal));
  if (tutorial) {
    markHelp();
    player.open(tutorial.id, el("watch"));
  } else feedback("The chapter example is unavailable. Try Show me how.");
});
el("prerequisite").addEventListener("click", () => {
  const skill = challenges[state.index];
  state.returnSkill = {id:skill.id, review:inReview()};
  openSkill(challenges.findIndex(item => item.id === prerequisites[skill.id]));
});
function returnToSkill() {
  const previous = state.returnSkill;
  state.returnSkill = null;
  if (previous) openSkill(challenges.findIndex(item => item.id === previous.id), previous.review);
}
el("back-to-skill").addEventListener("click", returnToSkill);
el("review").addEventListener("click", () => {
  const index = challenges.findIndex(skill => ["assisted","skipped","needs_review"].includes(state.skills[skill.id]?.status));
  if (index >= 0) {
    const record = recordFor(challenges[index]);
    if (record.finishedReview) {
      delete record.reviewDraft;
      delete record.reviewHelpUsed;
      record.finishedReview = false;
    }
    openSkill(index, true);
  }
});
el("show-help").addEventListener("click", () => {
  const open = el("help").hidden;
  el("help").hidden = !open;
  el("show-help").setAttribute("aria-expanded", String(open));
  el("show-help").textContent = open ? "Hide explanation" : "Show me how";
  if (open) {
    markHelp();
  }
});

el("skip").addEventListener("click", () => {
  const record = state.skills[challenges[state.index].id];
  if (!["passed", "assisted"].includes(record.status)) record.status = "skipped";
  advance();
});

function advance() {
  if (state.returnSkill) returnToSkill();
  else openSkill(inReview() ? challenges.length : state.index + 1);
}
el("next").addEventListener("click", advance);

el("check").addEventListener("click", async () => {
  if (busy) return;
  const challenge = challenges[state.index];
  const code = el("code").value;
  if (!code.split("\n").some(line => line.trim() && !line.trimStart().startsWith("#"))) {
    feedback("Add your Python code, then check it.", "retry");
    return;
  }
  busy = true;
  for (const id of ["check", "skip", "show-help", "next", "code", "watch", "nudge", "prerequisite", "back-to-skill"]) el(id).disabled = true;
  el("next").hidden = true;
  el("check").classList.add("primary");
  el("failure-detail").hidden = true;
  el("check").textContent = "Checking…";
  feedback("Checking with Python…");
  try {
    const results = await checkPython(challenge, code);
    const cases = inReview() ? reviewCases[challenge.id] : challenge.cases;
    const failed = results.findIndex(result => result.traceback || result.checks.some(check => !check.passed));
    if (failed < 0 && results.length !== cases.length) throw new Error("Python returned incomplete results. Try again.");
    if (failed >= 0) {
      const record = recordFor(challenge);
      record.attempts = (record.attempts || 0) + 1;
      record.status ??= "needs_review";
      const prerequisite = challenges.find(item => item.id === prerequisites[challenge.id]);
      if (prerequisite && record.attempts >= 2 && !state.returnSkill) {
        el("prerequisite").textContent = "Practice " + prerequisite.title.toLowerCase();
        el("prerequisite").hidden = false;
      }
      save();
      const test = cases[failed];
      const details = el("failure-detail");
      const input = Object.entries(test.inputs).map(([name,value]) => name + " = " + JSON.stringify(value)).join("\n");
      const expected = test.assertions.map(assertion => "Expected: " + assertion).join("\n");
      const trace = results[failed].traceback || results[failed].checks.find(check => !check.passed)?.error;
      details.textContent = [input, expected, trace, results[failed].stdout].filter(Boolean).join("\n\n");
      details.hidden = false;
      const result = results[failed];
      const detail = result?.traceback?.trim().split("\n").at(-1) ||
        result?.checks.find(check => !check.passed)?.error?.trim().split("\n").at(-1);
      const message = failed > 0
        ? "The first input passed. A changed input didn’t pass. Check that your code uses the supplied data."
        : "This input didn’t pass. Compare your variable with the expected result.";
      const missing = result.checks.find(check => !check.passed)?.error?.trim()
        .match(/NameError: name '(total|counts|totals)' is not defined$/);
      if (!result.traceback && missing) {
        const name = missing[1];
        const sum = challenge.id === "sum" && test.inputs.counts.reduce((a, b) => a + b, 0);
        const printedSum = challenge.id === "sum" && result.stdout.trim() === String(sum);
        feedback(printedSum
          ? `You printed ${sum}, the right number for this input. Save the result in total, then run again.`
          : `Python finished your code. Store your result in a variable named ${name}, then run again.`, "retry");
        details.hidden = true;
      } else {
        feedback(detail ? message + " " + detail : message, "retry");
      }
      return;
    }
    const record = state.skills[challenge.id];
    record.attempts = (record.attempts || 0) + 1;
    const status = helpUsed ? "assisted" : "passed";
    if (record.status !== "passed") record.status = status;
    if (inReview()) record.finishedReview = true;
    save();
    feedback(labels[status] + ". Your code worked on " + results.length + " input sets.", "pass");
    el("next").hidden = false;
    el("check").classList.remove("primary");
    el("next").textContent = state.returnSkill ? "Return to challenge" :
      inReview() || state.index === challenges.length - 1 ? "See progress" : "Next skill";
    el("back-to-skill").hidden = true;
  } catch (error) {
    feedback(error.message || "The Python check couldn’t finish.", "retry");
  } finally {
    busy = false;
    el("check").textContent = "Run & check";
    for (const id of ["check", "skip", "show-help", "next", "code", "watch", "nudge", "prerequisite", "back-to-skill"]) el(id).disabled = false;
    if (!el("next").hidden) el("next").focus();
  }
});

const viewport = window.visualViewport;
if (viewport) {
  function positionCheck() {
    const covered = document.documentElement.clientHeight - viewport.height - viewport.offsetTop;
    document.body.toggleAttribute("data-keyboard", covered > 100 && viewport.scale <= 1.01 && document.activeElement === el("code"));
    document.body.style.setProperty("--keyboard-bottom", Math.max(0, Math.round(covered)) + "px");
  }
  viewport.addEventListener("resize", positionCheck);
  viewport.addEventListener("scroll", positionCheck);
  el("code").addEventListener("focus", positionCheck);
  el("code").addEventListener("blur", positionCheck);
  document.querySelector(".run-actions").addEventListener("pointerdown", event => {
    if (document.body.hasAttribute("data-keyboard")) event.preventDefault();
  });
}

render();

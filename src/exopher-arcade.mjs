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
  }
];

const key = "biopython.exopher-arcade.v1";
const defaults = { index: 0, skills: {} };
let state = defaults;
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (Number.isInteger(saved?.index) && saved.index >= 0 &&
      saved.index <= challenges.length && saved.skills && typeof saved.skills === "object") state = saved;
} catch { /* The path also works without local storage. */ }

const el = id => document.getElementById(id);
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
      worker.postMessage({ id, type: "check", code, cases: challenge.cases });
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
  el("position").textContent = challenge ? (state.index + 1) + " / " + challenges.length : "";
  el("challenge").hidden = !challenge;
  el("complete").hidden = !!challenge;
  el("progress").open = !challenge;
  el("skills").replaceChildren(...challenges.map((skill, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = skill.title;
    button.addEventListener("click", () => { if (!busy) openSkill(index); });
    item.append(button, " " + (labels[state.skills[skill.id]?.status] || "Not checked"));
    return item;
  }));
  if (!challenge) return;
  const record = state.skills[challenge.id] ??= {};
  el("title").textContent = challenge.title;
  el("task").textContent = challenge.task;
  el("example").textContent = challenge.example;
  el("code").value = record.draft ?? challenge.starter;
  el("explanation").textContent = challenge.explanation;
  el("help-code").textContent = challenge.help;
  el("help").hidden = true;
  el("show-help").setAttribute("aria-expanded", "false");
  el("show-help").textContent = "Show me how";
  el("feedback").hidden = true;
  el("next").hidden = true;
  el("check").classList.add("primary");
}

function openSkill(index) {
  state.index = index;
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
  state.skills[challenges[state.index].id].draft = el("code").value;
  el("next").hidden = true;
  el("check").classList.add("primary");
  el("feedback").hidden = true;
  save();
});

el("show-help").addEventListener("click", () => {
  const open = el("help").hidden;
  el("help").hidden = !open;
  el("show-help").setAttribute("aria-expanded", String(open));
  el("show-help").textContent = open ? "Hide explanation" : "Show me how";
  if (open) {
    state.skills[challenges[state.index].id].helpUsed = true;
    save();
  }
});

el("skip").addEventListener("click", () => {
  const record = state.skills[challenges[state.index].id];
  record.status ??= "skipped";
  openSkill(state.index + 1);
});

el("next").addEventListener("click", () => openSkill(state.index + 1));

el("check").addEventListener("click", async () => {
  if (busy) return;
  const challenge = challenges[state.index];
  const code = el("code").value;
  if (!code.split("\n").some(line => line.trim() && !line.trimStart().startsWith("#"))) {
    feedback("Add your Python code, then check it.", "retry");
    return;
  }
  busy = true;
  for (const id of ["check", "skip", "show-help", "next", "code"]) el(id).disabled = true;
  el("next").hidden = true;
  el("check").classList.add("primary");
  feedback("Checking with Python…");
  try {
    const results = await checkPython(challenge, code);
    const failed = results.findIndex(result => result.traceback || result.checks.some(check => !check.passed));
    if (failed >= 0 || results.length !== challenge.cases.length) {
      const result = results[failed];
      const detail = result?.traceback?.trim().split("\n").at(-1) ||
        result?.checks.find(check => !check.passed)?.error?.trim().split("\n").at(-1);
      const message = failed > 0
        ? "The first input passed. A changed input didn’t pass. Check that your code uses the supplied data."
        : "This input didn’t pass. Compare your variable with the expected result.";
      feedback(detail ? message + " " + detail : message, "retry");
      return;
    }
    const record = state.skills[challenge.id];
    const status = record.helpUsed ? "assisted" : "passed";
    if (record.status !== "passed") record.status = status;
    save();
    feedback(labels[status] + ". Your code worked on " + results.length + " input sets.", "pass");
    el("next").hidden = false;
    el("check").classList.remove("primary");
    el("next").textContent = state.index === challenges.length - 1 ? "See progress" : "Next skill";
  } catch (error) {
    feedback(error.message || "The Python check couldn’t finish.", "retry");
  } finally {
    busy = false;
    for (const id of ["check", "skip", "show-help", "next", "code"]) el(id).disabled = false;
    if (!el("next").hidden) el("next").focus();
  }
});

render();

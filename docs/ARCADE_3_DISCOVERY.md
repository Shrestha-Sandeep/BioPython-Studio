# Arcade 3.0 — Adaptive Discovery Learning (2026-12-12)

Design for low cognitive friction, not shorter scientific content. Start with an interaction, then reveal explanation and code in context. Default to one meaningful interaction per quick session; focus mode suggests a checkpoint after three; deep mode has no checkpoint. None enforces a timer or interrupts an activity. Pausing and resuming must retain drafts and the exact interaction.

## First implementation
- Curated choice activities with explanatory feedback and a live threshold simulation across selected existing Python, microscopy, sequence and ML goals.
- Remaining goals retain their original prediction prompt and optional free-text prediction; reveal the original explanation on demand.
- Show a relevant concept after the learner acts; incorrect choices recommend guided practice; correct choices can proceed directly to the existing changed-input transfer task.
- Inline real Python results, explicit assistance, keyboard-friendly code tokens, optional checkpoint, local persistence.
- Topic selection includes pace preferences and suggested review in the selected chapter based on existing practice status and elapsed time (heuristic, not a certified mastery model).
- Preserve Studio, tutorials, all existing chapter data, worker and progress keys. Synthetic activities are marked as teaching examples.
- Avoid XP, leaderboards, streak pressure, forced timers, diagnostic claims, and artificial proficiency scores.

## Validation and limits
Curated activities cover only explicitly authored goals; the generic prediction path is available elsewhere. Add more visual and noncoding activities by content authoring, not invented generic scores. The quick/focus targets count distinct interactions, not minutes or mastery. Session preferences live on the device. Browser, phone keyboard, actual Python worker and curriculum regression testing are required before calling this fully validated.

## Rich interaction expansion
Added exact-set pixel selection, multiple-select, ordered workflows, display contrast, annotation overlap, quality trimming, group-safe splitting and classification-cutoff labs. Feedback is computed from synthetic examples, not a simulated Python execution. Learners can move directly to actual Python transfer or receive guided practice. Do not expose the explanation before an authored interaction; hide secondary actions after an answer.

## Connected research missions
A separate mission player reuses the same Arcade shell and saves its own per-mission interactions, so the existing course drafts and evidence remain intact. Three authored missions use one consistent synthetic dataset per mission: exopher quantification and QC, segmentation validation, and biological classifier evaluation. Five connected interactions build to an auditable descriptive report and a self-contained reproducible Python example. Mission results are not curriculum mastery, experimental data, or model validation. The Python examples are provided for reproduction rather than executed by the mission player; the existing course Python runtime remains unchanged.

## Focus navigator (3.3)
Path opens with a single suggested next action, not the full curriculum. Four explicit focus routes (Image AI, machine learning, Python and genomics), initial Image AI suggestion, compact resume, optional mission browsing, pace and full chapters. Suggestions use only locally stored changed-input practice evidence and mission completion, prioritize unfinished missions and due guided/retry practice, and avoid inferring mastery. The routes are curated starting points, not comprehensive curricula. Detailed explanations remain available on demand; remove duplicate motivation from authored answer reveals, retain scientific caveats in expanded explanations, and simplify pause checkpoints.

## Tap-to-code (3.4)
Thirty authored phase-specific code scaffolds for fifteen existing curriculum skills. One blank at a time, short prompt, no keyboard required. Apply opens the guided builder for a pristine draft; Prove starts with the independent editor, with an explicit optional guided builder. All generated code uses the existing real Python worker and changed-input checks; builder exposure is recorded as help and does not establish independent evidence. Existing custom drafts are protected, selections are saved per goal and phase, and users can switch to free code. No new scores or synthetic execution. The full curriculum and older activities remain intact.

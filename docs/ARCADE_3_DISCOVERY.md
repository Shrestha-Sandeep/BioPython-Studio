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

# BioPython Arcade 2.0 — Progressive Learning Architecture

Decision, 2026-12-12: Arcade is a progressive learning engine, not a Studio skin. Keep Studio and Exopher Arcade available. The interaction—not the editor—is the fundamental unit.

## Implemented first slice
- One screen per motivation, concept paragraph, prediction, reveal, practice, transfer and summary.
- Direct test bypasses known concepts; explicit skip does not mark mastery.
- Existing chapter data, worker, practice/transfer checks, per-chapter drafts and evidence remain authoritative.
- Separate local interaction resume state; topic picker and review of assisted/skipped practice.
- Tutorial opens on demand. Code editor and data appear only on practice screens; viewport-sized layout keeps the main action above the keyboard.
- Public checks are practice evidence, not certification. No invented user proficiency scores.
- Legacy interface remains available with ?legacyArcade=1; Studio is accessible from Arcade.

## Further work
Author rich visual, choice, arrange, debug and parameter interactions for each skill, rather than relying on generic prediction prompts. Validate image-dependent tasks, mobile keyboard, persisted sessions, curriculum coverage and transfer checks on real devices; then add spaced review scheduling and adaptive diagnostic routing. Do not equate opening an explanation with mastery. Foundation model curricula require separately validated content and are not implemented by this UI change.

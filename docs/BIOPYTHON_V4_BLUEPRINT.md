# BioPython Studio — V4 curriculum and delivery blueprint

Status: approved direction for staged development; new lessons are **planned, not implemented**.
Baseline: main commit `5cd84f9c34e747b541de4d9d4f521f01cbf9ebfc`. Reference date: 2026-12-27.
Machine-readable chapter plan: [v4_plan.json](../curriculum/v4_plan.json).

## Objective

Teach an experimental scientist to independently develop, evaluate and deploy AI for biological research, especially quantitative microscopy. Build on practical experience in experimental design rather than repeating generic biology tutorials. Learn programming by doing, but never confuse a correct exercise with research validity. BioPython is a learning environment, not a diagnosis or automated scientific certification system.

## Frozen baseline

| Track | Chapters | Goals | Activities |
|---|---:|---:|---:|
| Python (P01–P06) | 6 | 36 | 48 |
| Microscopy (I01–I13) | 13 | 91 | 117 |
| Sequence (N01–N04) | 4 | 17 | 25 |
| Baseline ML (L01–L03) | 3 | 12 | 18 |
| Advanced research (A00–A03, A05–A07) | 7 | 38 | 52 |
| Total | 33 | 194 | 260 |

The December audit read all 33 chapter JSON files: 1,445 public Apply/Prove test cases, every activity has a Prove check; 26 Apply review activities deliberately use reflection or pseudocode rather than automatic checks. The audit was structural, not an execution of every test. In particular 46 activities repeat the Apply task wording in Prove despite distinct fixtures; strengthen conceptual transfer as part of iterative QA. Existing README draft-status prose is old; the actual current catalog is authoritative for navigation.

Preserve IDs, chapter data, legacy drafts, progress keys, tutorials, Studio, Arcade Classic, Specimen Quest, Exopher Arcade and both current projects. Do not copy the same lesson into several skins. Keep source provenance, local image privacy and the private canonical production URL. A04 remains a conditional future 3D/time-lapse extension, not a missing mandatory chapter. The live LLM integration still needs provider account verification; do not make curriculum delivery dependent on paid AI.

## V4 structure

26 proposed new chapters, giving a target of **59 chapters** if all are implemented. The exact number of new exercises is decided only after each chapter is designed and tested. This is a prerequisite graph, not a locked gate or a demand to complete all 33 original chapters before progressing. Sequence/NGS and genomics are electives for the microscopy-first pathway; choose based on interests. Skills already demonstrated can be skipped.

### Phase 1 — Intermediate Python and local workflows

| Chapter | Outcomes | Prerequisites | Deliverable | Execution |
|---|---|---|---|---|
| P07 — Work with files and real tabular data | Use pathlib, glob, CSV/Excel and explicit schemas; parse specimen labels with regex; write source-safe reports. | P06, I07 | A manifest validator for messy microscopy exports | browser+local |
| P08 — Structure reusable scientific code | Use dataclasses/classes only when useful, modules, typing, exceptions, pytest and CLI arguments; version dependencies and Git changes. | P05, P06 | Tested analysis CLI with configuration | local |
| P09 — Connect scientific data sources | HTTP/JSON, safe API requests, status codes, SQL SELECT/JOIN/GROUP BY via SQLite; use fixtures and documented schemas. | P07, P08 | Query a small experiment registry and export a reproducible report | browser+local |

### Phase 2 — Math and expanded classical ML

| Chapter | Outcomes | Prerequisites | Deliverable | Execution |
|---|---|---|---|---|
| L04 — Understand the mathematics behind a model | Vectors, dot products, matrix shapes, probability, losses, derivatives and gradient descent in NumPy; connect to standardization. | I03, L02 | Fit simple linear regression from scratch and compare | browser |
| L05 — Build and compare scientific feature models | Preprocessing pipelines, encoding/scaling, random forests and boosting; avoid leakage, compare dummy and simple models. | L01, L02, L04, I09 | Feature classifier on labeled synthetic microscopy records | browser+local |
| L06 — Explore biological structure without labels | PCA, explained variance, k-means, cluster stability, confounding and batch effects; fit transformations on development data when used for prediction. | I03, L04 | Explore morphology features and distinguish structure from biological claims | browser |
| L07 — Tune and evaluate a complete ML workflow | Group-disjoint nested validation, threshold selection, class imbalance, calibration, uncertainty, learning curves and error analysis. | L03, L05, L06 | Frozen comparison of baselines on held-out biological groups | browser+local |

### Phase 3 — Deep learning with PyTorch

| Chapter | Outcomes | Prerequisites | Deliverable | Execution |
|---|---|---|---|---|
| D01 — Tensors and automatic differentiation | Shapes, batches, tensors, device moves, gradients and differentiation; reproduce a tiny optimization step. | L04, P08 | Train one neuron on diagnostic data | browser+local |
| D02 — Train and evaluate a neural network | Dataset/DataLoader, MLPs, activations, losses, optimizers, train/eval modes, seeds and checkpoints. | D01, L07 | Reproducible small classifier with error report | local |
| D03 — Convolution and transfer learning | CNNs, receptive fields, image transforms, augmentation, pretrained backbone, freeze/unfreeze and comparison to a classical baseline. | D02, I06 | Small biological-image classifier with independent splits | local |

### Phase 4 — Microscopy AI

| Chapter | Outcomes | Prerequisites | Deliverable | Execution |
|---|---|---|---|---|
| V01 — Prepare annotations and evaluate segmentation | Annotation format, masks vs boxes, splits by specimen/replicate, object matching, IoU, precision/recall, annotation uncertainty. | I10, A01, A03, D03 | Versioned annotation dataset and frozen baseline | local |
| V02 — Use pretrained microscopy models responsibly | Run a supported Cellpose or StarDist release; inspect inputs and scale; compare with watershed; evaluate domain shift and failure modes. | V01 | Benchmark pretrained segmentation versus classical pipeline | local |
| V03 — Adapt a model to a specific phenotype | Define phenotype; compare detector/segmentation/classification approaches; fine-tune only if appropriate labels exist; evaluate untouched groups, report limitations. | V02, L07 | Phenotype AI portfolio project | local |

### Phase 5 — Transformers and foundation models

| Chapter | Outcomes | Prerequisites | Deliverable | Execution |
|---|---|---|---|---|
| F01 — From tokens to attention and embeddings | Tokenization, embeddings, attention, position, transformer structure, inference versus training; use tiny inspectable examples. | D02 | Inspect token and embedding behavior | browser+local |
| F02 — Use pretrained models and compare baselines | Model cards, licensing, dataset provenance, task fit, inference, prompt variations and evaluation; choose text or biological sequence task. | F01 | Reproducible inference benchmark | local |
| F03 — Fine-tune a small model with PEFT | LoRA/adapters, dataset splits, supervised fine-tuning, memory constraints, evaluate pretrained versus adapted model; conceptual preference learning/RL boundaries. | F02, L07 | Adapter plus model card and held-out results | local |

### Phase 6 — Genomics and biological foundation models

| Chapter | Outcomes | Prerequisites | Deliverable | Execution |
|---|---|---|---|---|
| G01 — Work with single-cell expression matrices | AnnData, count matrices, sample/batch metadata, QC, normalization, variable genes, PCA/UMAP and clustering; distinguish data visualization from evidence. | N04, I07, L06 | Reproducible public single-cell QC notebook | local |
| G02 — Evaluate cell states and gene expression | Marker genes, cell-type annotation, doublets, batch effects, pseudobulk/donor-level inference, differential expression limitations. | G01, I12 | Cell annotation and donor-aware QC report | local |
| G03 — Evaluate a biological foundation model | Select a documented, accessible model for the exact modality; compare frozen embeddings and simple baselines; only adapt with sufficient data and lawful access. | G02, F02, F03 | Genomics AI portfolio project; no automatic claim of improved accuracy | local |

### Phase 7 — LLM application engineering

| Chapter | Outcomes | Prerequisites | Deliverable | Execution |
|---|---|---|---|---|
| E01 — Build a reliable model API client | Structured outputs, tokens/context, model selection, timeouts, retries, cost, credentials, data boundaries and tests. | P09, F01 | Validated scientific text extraction with synthetic examples | browser+local |
| E02 — Build a cited research-document RAG pipeline | Chunking, embeddings, vector retrieval, citation grounding, abstention, retrieval tests and answer evaluation. | E01, F02 | Research SOP Q&A with source citations | local |
| E03 — Build a tool-using scientific agent | Function calling, tool schemas, read-only tools, state, MCP client/server, scope and confirmation; isolate untrusted inputs. | E01, E02, P08 | Agent calls a sandboxed analysis function and explains results | local |
| E04 — Evaluate safety, reliability and observability | Regression evals, prompt injection, retrieval poisoning, privacy, permissions, trace/cost monitoring, deterministic baselines and failure handling. | E02, E03 | Evaluated research assistant with negative tests | local |

### Phase 8 — Local AI, deployment and portfolio

| Chapter | Outcomes | Prerequisites | Deliverable | Execution |
|---|---|---|---|---|
| O01 — Run models locally and manage compute | CPU/GPU, VRAM, quantization, environment locking, access permissions and measured latency/memory; use small models if hardware is limited. | D02, F02 | Local inference reproducibility report | local |
| O02 — Package and serve a scientific model | FastAPI, Docker, tests, validation, secure deployment, rate limits, logging, rollback and health checks. | P08, O01, E04 | Small privately deployed service; no public data or keys | local |
| O03 — Ship a reproducible AI-for-biology portfolio | Version data/code, README, install/run instructions, metrics, limitations, demo, model/data cards and independent reproducibility. | O02, V03, E04 | Four portfolio packages with evidence; G03 required for genomics milestone only | local |

## Four portfolio milestones

1. **Exopher Quantifier** — build from existing Exopher Data/Image Projects and chapters P07, P08, I07–I13, A01–A06. P07 produces the first file/metadata tool. Use an authorized public or synthetic dataset first; if actual research data become available, obtain permission and define endpoints, annotation and independent replicates. Produce a QC manifest, reproducible candidate count, uncertainty report and documented failures. Non-overlapping field totals versus means must be selected according to acquisition design.
2. **Phenotype AI** — L05/L07 + D03 + V01–V03. Compare classical measurement and feature-based classifier with an image model, group splits by replicate/animal and predefine held-out evaluation. A more complex model is not a success criterion; report if it fails to beat the baseline. Use annotated images appropriate to the phenotype, not generic cell masks as exopher labels.
3. **Genomics AI** — N01–N04 + G01–G03 + F02–F03. Start with a clearly licensed public single-cell dataset, use donor-aware evaluation and test a documented biological model only if modality, weights, license and inputs fit. Specific model names (including possible CellGemma-family options) must be verified before lesson authoring; do not assume any given model supports fine-tuning, this species or data type. Deliver a baseline, model card, evaluation, reproducible notebook and limitations.
4. **Scientific AI Assistant** — E01–E04 + O01–O03. Ingest non-sensitive approved SOPs, retrieve passages with citations, answer or abstain, call a limited analysis tool. A regression suite of at least 30 authored questions across supported, unsupported, ambiguous and adversarial examples; log retrieval, failures, latency and cost without storing sensitive material. Package privately.

Each project has three levels: guided browser practice, independent unfamiliar-input exercise, and a real local project. No claim of independent mastery without evidence. Export notebooks/scripts with a pinned environment, instructions, checks, sample data or documented lawful access, and interpretation. Do not require the user's unpublished PhD data; those are optional, local-only and permission-dependent. Portfolio publication is separate and requires review.

## Learning experience (one content source)

- Make each interaction one clear task: diagnostic → predict/discover → run → modify/write → check → fresh-data transfer → delayed review.
- Use Test me first for skills the learner thinks they know. A correct multiple-choice response alone is not enough to skip coding; require an unassisted changed-input task and label it evidenced practice, not certified mastery.
- Prefer direct positive/correct or incorrect feedback with a brief explanation and one concrete next action. Show tracebacks and input-specific failures. Keep immediate tasks prominent in comments. Color is supplementary: do not rely on color alone.
- Progressive hints: concept cue, narrow clue, worked example only on request. Record assisted vs unassisted attempts separately. AI assistance must mark an attempt as assisted and never replace deterministic code checks or the learner's scientific reasoning.
- Retain quick one-interaction, focused three-interaction and deep modes. Recommend one next useful skill, use existing status evidence and delayed review; avoid punitive streaks, forced navigation, unrelated gamification and teaching known skills twice.
- Add a common progress adapter only after mapping the separate localStorage keys used by Classic/Studio and Quest. Preserve original keys; migration must be idempotent and recoverable. Distinguish skipped, practised, guided, independent practice, due for review and local project evidence. No silent loss or merging unrelated skills.
- Keep help contextual and optional. Include code/result only with explicit opt-in and review before cloud AI transmission; never submit image files, credentials, private assay data or unpublished records automatically. AI replies are supportive, not grades. Keep deterministic help usable when credits or AI activation are unavailable.
- Use one app link; preserve existing phone-friendly button behavior above keyboard. Verify 320–430px phones, tablet, desktop, portrait/landscape, open keyboard, contrast/focus, dark/light, reduced motion and muted sound. Preserve locally saved progress across skins and deployment updates.

## Runtime boundaries

The current static app runs real Python in Pyodide; do not require heavy GPU libraries in that runtime, and do not claim a browser simulation is a trained model. `browser+local` chapters have a short real-browser exercise (using verified available packages or pure Python/NumPy, with fixtures) and a required independent local artifact. `local` chapters use interactive browser concept activities, runnable exported notebooks/scripts and a local execution guide; only artifact evidence can mark local tasks as verified. Local instructions support CPU when feasible, small datasets/models, transparent compute requirements and optional Colab/remote GPU with explicit data consent. No paid services or API credit purchases as prerequisites. Record dependency versions and verify model licenses and compatibility at implementation time. Do not load untrusted pickles or run unknown downloaded code.

Optional later electives: quantitative 3D/time-lapse, protein structure prediction/AlphaFold interpretation, spatial omics, preference learning/RL and advanced GPU operations. These are not blockers to employable applied microscopy AI competencies; add only after core validation and explicit demand.

## Sources and reference alignment

- [Harvard CS50P](https://cs50.harvard.edu/python/syllabus/) — intermediate language, tests, file I/O, regex and classes.
- [Witz Python image processing](https://guiwitz.github.io/PyImageCourse_beginner/README.html) and [Bankhead Bioimage Analysis](https://bioimagebook.github.io/) — preserve microscopy educational spine and attribution.
- [Google ML Crash Course](https://developers.google.com/machine-learning/crash-course/) and [Andrew Ng Machine Learning Specialization](https://www.coursera.org/specializations/machine-learning-introduction) — mathematical and model coverage.
- [PyTorch Learn the Basics](https://docs.pytorch.org/tutorials/beginner/basics/intro.html) and [Cellpose training documentation](https://cellpose.readthedocs.io/en/latest/train.html) — practical model workflows. Verify installed version, weights, licensing and validation datasets for exact implementation.
- [Scanpy tutorials](https://scanpy.scverse.org/en/stable/tutorials/basics/clustering.html) and [Hugging Face LLM Course](https://huggingface.co/learn/llm-course/chapter1/1) — biological matrix analysis and transformers.
- [Roadmap.sh AI Engineer](https://roadmap.sh/ai-engineer) — application engineering, retrieval, agents and evaluation. Use as coverage guidance, not a demand to teach every vendor or tool.

The blueprint is an original curriculum with references, not a copy of course material. Every new exercise and illustration must have a documented source/license when borrowing an asset.

## Development contract and sequence

1. Commit this blueprint and manifest on a new branch. No app/runtime changes yet. Validate unique IDs, prerequisites, and planned status.
2. Next implement P07 first as the pilot: reconcile catalog/loader, define original goal JSON, real CSV/regex exercise and safe target paths, one concept tutorial, checked Apply and fresh Prove fixtures, independent local Excel/path workflow, capstone/review, mobile journey, export and docs. If Excel is not supported by Pyodide, use an honest CSV exercise and an actual local Excel notebook; never simulate file imports.
3. Verify P07 in both Arcade skins plus Studio. Verify existing P01–A07 regression, changed input and incorrect solution failures, persisted progress, tutorial/keyboard behavior, local execution and artifact export. Review source/license and biological interpretation. If defects, revise and rerun. No expansion until the pilot passes.
4. Finish P08–P09, then L04–L07. Expand one coherent chapter at a time; update plan and delivery record after every verified increment. The first four portfolio deliverables are milestones, not a reason to block beginner learning.
5. Subsequent phases: D01–D03, V01–V03, F01–F03, G01–G03, E01–E04, O01–O03. Adjust order based on prerequisites and user learning focus; genomics optional, AI engineering can start after E01 prerequisites.
6. For each new chapter: research exact references and implementation/runtime; write goals and original examples; design diagnostic + worked + independent changed-input exercise; implement actual execution/feedback; write tests including incorrect and corner cases; check source, scientific correctness and accessibility; run real browser/local QA; revise until accepted; tag implemented separately from verified. Record QA and remaining limitations. Use the same content in Studio and Arcade.
7. Deploy to a private preview branch for validation before production promotion. Only promote stable increments after regression tests and representative browser tests. Maintain existing private canonical domain and release log. No new public preview, no changes to access protections or billing.
8. Keep human learner outcome separate from technical QA. No invented 9.5/10 rating; record how many unassisted tasks and projects were completed, retention on later data and real failures.

## Initial completion map

- Baseline audit: structurally verified, full execution/human trials not rerun.
- V4 blueprint and manifest: authored; prerequisite and ID validation required before commit.
- P07–O03: planned (26 of 26, zero shipped).
- Adaptive improvements and four portfolio packages: planned, some current synthetic project scaffolds reusable.
- AI Tutor: existing backend/interface; account credit verification deferred by learner.
- Current production: untouched by this document.

**Next work item: P07 — Work with files and real tabular data.**

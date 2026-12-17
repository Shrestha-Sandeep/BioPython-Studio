"use strict";
(() => {
const P_IDS=["P01","P02","P03","P04","P05","P06"];
const I_IDS=["I01","I02","I03","I04","I05","I06","I07","I08","I09","I10","I11","I12","I13"];
const N_IDS=["N01","N02","N03","N04"];
const L_IDS=["L01","L02","L03"];
// Unified 33-chapter course: A04 is conditional, not a missing mandatory module.
const A_IDS=["A00","A01","A02","A03","A05","A06","A07"];
const IDS=[...P_IDS,...I_IDS,...N_IDS,...L_IDS,...A_IDS];
const chapterTitles = {
  "A00": "Local scientific Python bridge",
  "A01": "Native-image source audit",
  "A02": "Candidate segmentation and sensitivity",
  "A03": "Annotated validation and independent transfer",
  "A05": "Biological replication, statistics and uncertainty",
  "A06": "Reproducible batch-image software",
  "A07": "Independent annotated microscopy research capstone",
  "I01": "Open a real microscopy image",
  "I02": "Crop and inspect image planes",
  "I03": "Calculate useful pixel measurements",
  "I04": "Display an interpretable microscopy image",
  "I05": "Separate image foreground from background",
  "I06": "Clean a mask and label candidate nuclei",
  "I07": "Clean a scientific measurements table",
  "I08": "Merge measurements and make a report",
  "I09": "Measure nuclear features and protein signal",
  "I10": "Validate tracking and segmentation",
  "I11": "Respect biological replicates and batches",
  "I12": "Report uncertainty without misleading plots",
  "I13": "Build the complete image-analysis pipeline",
  "L01": "Frame a biologically defensible prediction",
  "L02": "Build interpretable ML baselines",
  "L03": "Evaluate genuinely unseen biological data",
  "N01": "Validate and transform DNA sequences",
  "N02": "Read real FASTA and FASTQ records",
  "N03": "Inspect read quality, trim and align",
  "N04": "Summarize coverage and count features",
  "P01": "Run your first scientific program",
  "P02": "Create trustworthy sample labels",
  "P03": "Filter recorded microscope fields",
  "P04": "Organize experimental metadata",
  "P05": "Make a reusable analysis function",
  "P06": "Save and reproduce a real script"
};
window.BioPythonCourseCatalog=Object.freeze({ids:IDS,titles:chapterTitles,groups:[P_IDS,I_IDS,N_IDS,L_IDS,A_IDS]});
})();

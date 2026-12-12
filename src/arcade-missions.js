/* Mission data and calculations. All observations are synthetic. */
(() => {
 "use strict";
 const exopherRows=[
  {animal:"W01",group:"WT",fields:[2,1]},
  {animal:"W02",group:"WT",fields:[0,1]},
  {animal:"W03",group:"mutant",fields:[4,2]},
  {animal:"W04",group:"mutant",fields:[3,null]}
 ];
 const complete=exopherRows.filter(r=>r.fields.length===2&&r.fields.every(Number.isFinite));
 const totals=complete.map(r=>({...r,total:r.fields.reduce((a,b)=>a+b,0)}));
 const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
 const byGroup=Object.fromEntries(["WT","mutant"].map(g=>{const a=totals.filter(r=>r.group===g);return [g,{n:a.length,mean:mean(a.map(r=>r.total))}];}));
 const exopherReport=()=>({totals:totals.map(r=>[r.animal,r.group,r.total]),excluded:exopherRows.filter(r=>!complete.includes(r)).map(r=>r.animal),groups:byGroup});
 const image=[[10,20,20,15,12],[12,180,120,85,15],[10,160,90,130,20],[10,25,25,140,12]];
 const truth=[6,7,11,12,13,18];
 const cutoffs=[80,100,150];
 function segmentation(t){
  const predicted=image.flat().flatMap((v,i)=>v>=t?[i]:[]);
  const tp=predicted.filter(i=>truth.includes(i)).length,fp=predicted.length-tp,fn=truth.length-tp;
  return {threshold:t,predicted,tp,fp,fn,iou:tp/(tp+fp+fn)};
 }
 const animals=[{id:"A",label:0,fields:[.10,.20]},{id:"B",label:1,fields:[.80,.90]},{id:"C",label:0,fields:[.20,.60]},{id:"D",label:1,fields:[.60,.80]}];
 const testAnimals=animals.filter(a=>["C","D"].includes(a.id)).map(a=>({...a,score:mean(a.fields)}));
 function classify(t){const r={tp:0,fp:0,tn:0,fn:0};for(const a of testAnimals){r[a.score>=t?(a.label?"tp":"fp"):(a.label?"fn":"tn")]++;}return {...r,accuracy:(r.tp+r.tn)/testAnimals.length};}
 const q=(id,title,context,options,correct,feedback)=>({id,kind:"choice",title,context,options,correct,feedback});
 const pick=(id,title,context,options,correct,feedback)=>({id,kind:"select",title,context,options,correct,feedback});
 const lab=(id,title,context,kind,feedback)=>({id,title,context,kind,feedback});
 const missions=[
 {id:"exopher",title:"Count exophers without fooling yourself",tag:"Python · quantitative biology",description:"Turn raw field counts into an auditable per-worm comparison.",outcome:"A sample-level QC and descriptive summary",data:"Four synthetic worms, two planned non-overlapping fields per worm. Counts are already assigned; this exercise does not detect exophers in images.",
 steps:[
 q("unit","What is your experimental unit?","Each worm contributes two planned fields.",["The worm","Each individual exopher","Each image field"],0,"Fields are nested within worms; a group comparison uses independent biological units if the design supports that assumption."),
 pick("qc","Which worms meet the declared QC rule?","Before looking at group means, require both field counts to be present. A measured zero is valid.",exopherRows.map(r=>r.animal+" · "+r.group+" · "+r.fields.map(v=>v===null?"missing":v).join(" + ")),[0,1,2],"W04 is incomplete. Keep its missing field distinct from a measured zero, and record its exclusion."),
 q("sum","Combine non-overlapping fields.","Use the QC-passing worms only. The fields partition the observed area.",["W01 = 3; W02 = 1; W03 = 6","W01 = 1.5; W02 = 0.5; W03 = 3","W01 = 3; W02 = 1; W03 = 6; W04 = 3"],0,"Sum both non-overlapping fields within each complete worm. The incomplete worm is not comparable under this rule."),
 lab("compare","Compare the two groups.","Now examine the per-worm totals rather than treating image fields as separate replicates.","counts","WT mean = 2 (n = 2); mutant mean = 6 (n = 1). The difference is descriptive."),
 q("claim","What can you report?","One mutant worm survives the QC rule.",["Mutation causes a significant increase","The observed mutant count is higher; more independent worms and an exclusion audit are needed","Six mutant exophers constitute six independent animals"],1,"The sample is tiny and exclusions could be informative. Do not claim significance, causality or a population effect.")
 ]},
 {id:"segmentation",title:"Validate a candidate segmentation",tag:"Microscopy · image analysis",description:"Compare threshold candidates with one synthetic annotation, then state what is actually validated.",outcome:"A threshold audit with pixel-level IoU",data:"A synthetic 4 × 5 grayscale image and six annotated foreground pixels. One annotation is not independent validation.",
 steps:[
 q("polarity","Which pixels are the foreground?","The target structures are bright relative to background.",["Intensity below cutoff","Intensity at or above cutoff","Every pixel"],1,"The declared polarity is bright foreground. A threshold produces a candidate mask, not a biological identity."),
 lab("inspect","Compare three threshold candidates.","Switch between 80, 100 and 150. Inspect the mask and reference, not just the apparent brightness.","segmentation","IoU is the intersection divided by the union. Compare missed reference pixels and extra predicted pixels."),
 q("rank","Which tested cutoff has the largest IoU?","Use only the three candidates you just evaluated.",cutoffs.map(String),0,"80 has IoU 6/7 ≈ 0.86; 100 has 5/6 ≈ 0.83; 150 has 2/6 ≈ 0.33. This is a comparison on the same annotation."),
 q("failure","What error remains at cutoff 80?","The annotated foreground contains six pixels.",["One extra foreground pixel","Two missing foreground pixels","No error"],0,"The cutoff retains all six reference pixels and includes one false-positive pixel. IoU is not an object-count metric."),
 q("claim","What is the next defensible step?","The best of three candidates was chosen on this annotation.",["Declare the threshold universally accurate","Evaluate the selected method on independent annotated images with an object-level metric if needed","Tune repeatedly on the same mask and report it as test accuracy"],1,"Selecting and evaluating on the same annotation is tuning evidence. Independent data are needed for generalization.")
 ]},
 {id:"ml",title:"Evaluate a biological classifier honestly",tag:"Machine learning · experimental design",description:"Build a subject-disjoint split and examine the prediction threshold at the animal level.",outcome:"An audited held-out confusion matrix",data:"Four synthetic animals, each with two correlated field scores. Scores are illustrative; no real model has been fitted.",
 steps:[
 q("split","Which split keeps biological groups independent?","All fields from an animal must stay together.",["Train A/B; test C/D","Train one field from every animal; test the other","Train and test both contain D"],0,"Keeping each animal in only one partition avoids subject overlap. Here C and D are designated test animals."),
 q("aggregate","How will you produce an animal-level score?","C: field scores 0.20, 0.60; D: 0.60, 0.80. Use the declared arithmetic mean.",["C = 0.40, D = 0.70","C = 0.80, D = 1.40","C = 0.20, D = 0.60"],0,"Average within each animal as declared: C = 0.40, D = 0.70. This aggregation rule should be fixed before testing."),
 lab("cutoff","Inspect the cutoff trade-off.","C is negative and D is positive. Compare illustrative cutoffs 0.30, 0.50 and 0.75. This is an exploratory demonstration, not threshold selection on a real test set.","classifier","At 0.50 both examples are correct; lowering the threshold adds a false positive, and raising it adds a false negative."),
 q("interpret","What can two correct test predictions establish?","At the example cutoff 0.50: TP = 1, TN = 1.",["The model is 100% accurate on future animals","Two of two illustrative test animals were correctly classified","The model probabilities are calibrated"],1,"Observed accuracy on two examples is not a robust estimate of future performance or calibration."),
 q("next","How would you choose the cutoff in a real project?","You need an unbiased final test.",["Choose it on the final test and quote that accuracy","Choose it using training/validation data, then evaluate once on untouched test groups","Choose it by inspecting every test label repeatedly"],1,"Preserve the final test as an independent evaluation. Report uncertainty and performance across biologically independent data.")
 ]}
 ];
 function assess(step,answer){
  if(step.kind==="choice")return Number.isInteger(answer)&&answer===step.correct;
  if(step.kind==="select")return Array.isArray(answer)&&answer.length===step.correct.length&&new Set(answer).size===answer.length&&answer.every(v=>step.correct.includes(v));
  if(step.kind==="counts")return answer==="reviewed";
  if(step.kind==="segmentation")return Array.isArray(answer)&&cutoffs.every(t=>answer.includes(t));
  if(step.kind==="classifier")return Array.isArray(answer)&&[30,50,75].every(t=>answer.includes(t));
  return false;
 }
 function summary(id){
  if(id==="exopher"){const r=exopherReport();return {rows:r.totals.map(([a,g,t])=>[a+" · "+g,String(t)]).concat([["WT mean (n = 2)","2"],["Mutant mean (n = 1)","6"],["Excluded","W04 · incomplete"]]),limit:"Descriptive comparison only; inspect the exclusion and collect independent biological replicates."};}
  if(id==="segmentation")return {rows:cutoffs.map(t=>["Cutoff "+t, "IoU "+segmentation(t).iou.toFixed(2)]),limit:"Tuning on one synthetic annotation is not independent validation or proof of biological object identity."};
  if(id==="ml"){const r=classify(.5);return {rows:[["Train groups","A, B"],["Test groups","C, D"],["Example cutoff","0.50"],["TP / FP / TN / FN",[r.tp,r.fp,r.tn,r.fn].join(" / ")],["Illustrative accuracy","2 / 2"]],limit:"Scores are synthetic. Cutoff comparison is exploratory; use validation data for cutoff selection and an untouched biological test set for final evaluation."};}
  return null;
 }
 const scripts={
 exopher:"rows = [('W01','WT',[2,1]), ('W02','WT',[0,1]), ('W03','mutant',[4,2]), ('W04','mutant',[3,None])]\nvalid = [(a,g,sum(f)) for a,g,f in rows if len(f)==2 and None not in f]\nprint('Per-worm totals:', valid)\nfor group in ('WT','mutant'):\n    values = [v for a,g,v in valid if g == group]\n    print(group, 'n=', len(values), 'mean=', sum(values)/len(values) if values else None)\nprint('Excluded:', [a for a,g,f in rows if len(f)!=2 or None in f])",
 segmentation:"image = [[10,20,20,15,12],[12,180,120,85,15],[10,160,90,130,20],[10,25,25,140,12]]\ntruth = {6,7,11,12,13,18}\nvalues = [v for row in image for v in row]\nfor cutoff in (80,100,150):\n    pred = {i for i,v in enumerate(values) if v >= cutoff}\n    iou = len(pred & truth) / len(pred | truth)\n    print(cutoff, 'IoU=', round(iou,3), 'FP=', len(pred-truth), 'FN=', len(truth-pred))",
 ml:"scores = {'C': (0, [0.20,0.60]), 'D': (1, [0.60,0.80])}\nfor cutoff in (0.30,0.50,0.75):\n    counts = dict(TP=0,FP=0,TN=0,FN=0)\n    for label,fields in scores.values():\n        predicted = sum(fields)/len(fields) >= cutoff\n        key = ('TP' if label else 'FP') if predicted else ('FN' if label else 'TN')\n        counts[key] += 1\n    print(cutoff, counts)"
 };
 globalThis.BioPythonMissions=Object.freeze({missions,exopherRows,exopherReport,image,truth,cutoffs,segmentation,animals,testAnimals,classify,assess,summary,scripts});
})();

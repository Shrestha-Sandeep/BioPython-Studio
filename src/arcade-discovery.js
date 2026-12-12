/* Curated interaction-first activities. Synthetic data, unless explicitly credited.
   CommonJS-free classic script for the static browser app; export via global for Node tests. */
(() => {
  "use strict";
  const q=(prompt,stimulus,choices,correct,feedback,code)=>({kind:"choice",prompt,stimulus,choices,correct,feedback,code});
  const catalog={
    "P01-G01":q("What appears in the output?","sample = 'N2'\nfields = 6\nprint(sample, fields)",["Nothing","One line: N2 6","Three separate lines"],1,["Assignments create values silently; print displays them.","Exactly. One print call emits one line.","The two assignments do not produce output."],"print(sample, fields)"),
    "P01-G02":q("The sample changes. Which report still works?","specimen = 'mutA'\nfields = 8",["print('N2', 6)","print(specimen, fields)","print('specimen', 'fields')"],1,["Hardcoded values still refer to the old sample.","Variable names refer to the current data.","Quoted names are literal text, not variable lookups."],"print(specimen, fields)"),
    "P01-G03":q("How wide is the object?","width_px = 40\num_per_px = 0.25",["10 µm","160 µm","40 µm"],0,["Correct. Pixels multiplied by µm/pixel gives µm.","Dividing by pixel size is the wrong direction for this conversion.","Pixel count is not a physical length."],"width_um = width_px * um_per_px"),
    "P01-G04":q("Which result is a Boolean?","count = 6\nscale = 0.25",["count * scale","count > 5","count + 1"],1,["This produces a float.","A comparison returns True or False.","This produces an integer."],"passed = count > 5"),
    "P01-G05":q("Find the bug before running.","sample_id = 'N2'\nprint(sample)",["Wrong variable name","Missing number","Python cannot print text"],0,["Correct. sample is not defined; use sample_id.","No number is required to print a string.","Python can print strings. The name is the problem."],"print(sample_id)"),
    "P01-G06":q("How do you check what a function accepts?","You need to use round() on a measurement.",["Guess the arguments","Inspect help(round)","Copy an unrelated example"],1,["Guessing can silently introduce bad assumptions.","Correct. Inspect the callable and its documented arguments.","A copied example may have different input requirements."],"help(round)"),
    "P01-G07":q("Why can a notebook show a stale result?","Cell 1: x = 4\nCell 2: print(x)\nThen edit cell 1 to x = 8 without executing it.",["The output updates automatically","The kernel still has x = 4","Python averages the two values"],1,["Editing code does not execute it.","Exactly. Notebook state belongs to the running kernel.","Assignment replaces values only when executed."],"# Restart kernel, then run all cells in order."),
    "P02-G03":q("Does a score exactly at the cutoff pass?","score = 0.80\nminimum = 0.80\nscore >= minimum",["Yes","No","Only if rounded"],0,["Correct: >= includes equality.","A strict > comparison would reject equality.","No rounding is needed in this example."],"passed = score >= minimum"),
    "P03-G01":q("Select the first acquired field.","fields = ['F01', 'F02', 'F03']",["fields[1]","fields[0]","fields[-1]"],1,["Index 1 is the second entry.","Correct. Python indexing starts at zero.","Negative index -1 selects the final entry."],"first = fields[0]"),
    "P03-G04":q("Count the total exophers across the recorded fields.","counts = [2, 0, 3, 1, 4]",["5","10","4"],1,["Five is the number of fields, not the sum.","Correct. The observed counts add to ten.","Four is the maximum individual count."],"total = sum(counts)"),
    "P04-G03":q("How many distinct specimens were recorded?","ids = ['W01', 'W02', 'W01', 'W03']",["4","2","3"],2,["Four records include one repeated specimen.","Only W01 is repeated, leaving three unique IDs.","Correct. A set removes repeated identifiers."],"n_unique = len(set(ids))"),
    "P05-G01":q("Which function gives the caller a reusable value?","def convert(px, scale):\n    # width in µm",["print(px * scale)","return px * scale","px * scale"],1,["Printing displays the result but does not return it.","Correct. return makes the computed result available to the caller.","An expression alone is discarded by this function."],"return px * scale"),
    "I01-G01":q("Add 2 to every pixel.","values = np.array([10, 20, 30])\nvalues + 2",["[10, 20, 30, 2]","[12, 22, 32]","62"],1,["NumPy addition is not list concatenation.","Correct. Broadcasting applies the scalar to every element.","No sum is being calculated."],"shifted = values + 2"),
    "I01-G02":q("How many rows and columns?","image = [[1, 2, 3],\n         [4, 5, 6]]",["2 rows, 3 columns","3 rows, 2 columns","6 rows"],0,["Correct. Shape is (2, 3).","The first axis is rows, the second is columns.","There are six elements but only two rows."],"np.asarray(image).shape"),
    "I01-G03":q("Which value does image[1, 2] select?","image = np.array([[10, 20, 30],\n                  [40, 50, 60]])",["20","50","60"],2,["That is row 0, column 1.","That is row 1, column 1.","Correct. Zero-based row 1, column 2."],"pixel = image[1, 2]"),
    "I01-G04":q("Can this file support calibrated fluorescence measurements?","A published RGB PNG of a fluorescence micrograph (no raw intensities or acquisition metadata).",["Yes, every pixel is a detector count","No, it can illustrate processing but not establish raw calibrated intensity","Yes, after converting it to TIFF"],1,["Display pixels are not necessarily detector readings.","Correct. Provenance determines what claims the file supports.","Changing the container format does not recover lost source data."],"# Record the source, format and calibration status."),
    "I05-G01":q("Subtract the measured background.","signal = 120\nbackground = 30",["150","90","4"],1,["Background correction subtracts the background.","Correct, given this declared background estimate.","That is a ratio, not a subtraction."],"corrected = signal - background"),
    "I05-G04":{kind:"threshold",prompt:"Separate two bright objects from background.",code:"mask = image >= threshold"},
    "I05-G05":{kind:"threshold",prompt:"Inspect whether a candidate threshold separates the bright objects.",code:"mask = image >= threshold"},
    "I05-G06":{kind:"threshold",prompt:"Move the cutoff. Does candidate area stay stable?",code:"area = (image >= threshold).sum()"},
    "I06-G02":q("Do two diagonally touching pixels form one object?","1 0\n0 1\n\nUse 4-neighbor connectivity.",["One","Two","Cannot tell"],1,["Diagonal contact joins objects only under 8-neighbor connectivity.","Correct. They do not share an edge.","Connectivity is specified, so the count is defined."],"# Choose connectivity explicitly before labeling."),
    "N01-G01":q("Which base is ambiguous?","sequence = 'ACNGT'",["C","N","T"],1,["C is a defined cytosine call.","Correct. N indicates an unspecified nucleotide.","T is a defined thymine call."],"ambiguous = sequence.count('N')"),
    "N01-G02":q("Calculate GC among unambiguous calls.","sequence = 'GCATNN'\nExclude N from the denominator.",["33.3%","50%","66.7%"],1,["That uses all six positions, including N.","Correct: two GC bases among four unambiguous calls.","There are only two GC calls."],"gc_fraction = 2 / 4"),
    "N01-G03":q("Choose the reverse complement.","5′–ATGC–3′",["TACG","GCAT","CGTA"],1,["This complements but does not reverse.","Correct. Complement each base and reverse the order.","This reverses but does not complement."],"# Reverse the sequence and complement A↔T, C↔G."),
    "L01-G01":q("What is the biological sample size?","Animal A: 3 fields\nAnimal B: 2 fields\nAnimal C: 4 fields",["9 animals","3 animals","3 fields"],1,["Nine fields are technical/subsample observations, not nine independent animals.","Correct. Three distinct animals are represented.","Three is the animal count; nine fields were acquired."],"n_animals = len(set(animal_ids))"),
    "L01-G02":q("Which split leaks animal identity?","Train animals: A, B, C\nTest animals: C, D",["There is no overlap","Animal C occurs in both sets","Only animal D leaks"],1,["C is present in both sets.","Correct. Shared subjects can inflate apparent performance.","D appears only in test."],"overlap = set(train_groups) & set(test_groups)"),
    "L01-G04":q("When should the imputation median be fitted?","Training measurements: 2, 4, missing\nHeld-out measurements: 100, 120",["Using train and test together","Only using training data","Only using test data"],1,["The held-out distribution would influence training preprocessing.","Correct. Fit on training data, then apply the same transform to test.","Test data must not determine training preprocessing."],"# Fit the preprocessing step on training data only."),
    "L02-G01":q("Is 95% accuracy impressive here?","95 negative samples, 5 positive samples.\nA model predicts every sample negative.",["Yes, it detects most positives","No, it matches a majority baseline","Yes, 95% implies good calibration"],1,["It detects zero positives.","Correct. Compare against a baseline and inspect minority-class performance.","Accuracy does not establish probability calibration."],"# Compare with a dummy majority-class classifier."),
    "L03-G02":q("What is the sensitivity?","5 actual positives\n0 predicted positive",["95%","100%","0%"],2,["That may be overall accuracy, not sensitivity.","No actual positive is detected.","Correct. TP / (TP + FN) = 0 / 5."],"sensitivity = 0 / 5")
  };
  const pixels=[
   [12,18,24,16,10,12,15,12],
   [18,35,90,65,21,30,22,10],
   [15,88,190,165,73,125,92,18],
   [21,110,240,210,90,200,155,25],
   [12,45,140,130,48,160,110,19],
   [15,25,30,20,16,45,35,12]
  ];
  function maskStats(threshold){
    const mask=pixels.map(r=>r.map(v=>v>=threshold));
    const seen=new Set();let regions=0,area=0;
    for(let y=0;y<mask.length;y++)for(let x=0;x<mask[y].length;x++){
      if(!mask[y][x])continue;area++;const key=y+":"+x;if(seen.has(key))continue;
      regions++;const stack=[[y,x]];seen.add(key);
      while(stack.length){const [a,b]=stack.pop();for(const [dy,dx] of [[1,0],[-1,0],[0,1],[0,-1]]){const c=a+dy,d=b+dx,k=c+":"+d;if(mask[c]?.[d]&&!seen.has(k)){seen.add(k);stack.push([c,d]);}}}
    }
    return {mask,regions,area};
  }
  function evaluateChoice(activity,index){
    if(activity?.kind!=="choice"||!Number.isInteger(index)||index<0||index>=activity.choices.length)return null;
    return {correct:index===activity.correct,message:activity.feedback[index]};
  }
  // All visual metrics derive from the same synthetic pixel matrix and the inclusive cutoff.
  function thresholdFeedback(t){
    const {regions,area}=maskStats(t);
    if(area===0)return "No foreground remains. Lower the cutoff.";
    if(t<45)return "Many low-intensity pixels remain. Inspect background inclusion.";
    if(regions===2&&t>=100&&t<=110)return "Two connected regions remain at this cutoff. Compare adjacent thresholds; this is not biological validation.";
    if(t>140)return "Higher thresholds remove lower-intensity pixels; inspect the loss of candidate area.";
    return regions+" connected candidate region"+(regions===1?"":"s")+". Compare nearby cutoffs.";
  }
  globalThis.BioPythonDiscovery=Object.freeze({catalog,pixels,maskStats,evaluateChoice,thresholdFeedback});
})();

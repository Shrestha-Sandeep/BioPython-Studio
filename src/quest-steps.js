/* P01. All numbers are invented practice data. Each ordered program has
   an explicit execution order. Grading uses the chapter fixtures. */
(() => {
  "use strict";
  const stages = ["Predict", "Choose", "Arrange", "Fill in", "Debug", "Write", "New data"];
  const missions = [
    {
      title:"Label a specimen", target:"N2_P03: 6 fields",
      write:"Build the label in report and print it.",
      order:['label = f"{specimen}: {fields} fields"', 'report = label', 'print(report)'],
      why:"Build label first. Python needs a value for report before it can print it.",
      gap:'report = f"{specimen}: {fields} fields"\n___(report)', word:"print",
      broken:'report = "{specimen}: {fields} fields"\nprint(report)',
      bug:"The braces print as text. Fix the label.",
      hint:"Put f before the opening quote. Python then fills each pair of braces with the value inside.",
      success:"The label changes with the specimen, even when it has zero fields.",
      next:"Log observations", goal:"WT_P07 | 4 observations",
      task:"Save the observation label in outcome. Use sample and observed.",
      clue:"Use an f-string with a space on each side of the vertical bar."
    },
    {
      title:"Add the channel", target:"N2_P03: 5 fields, channel GFP",
      write:"Save this label in description using all three inputs.",
      order:['label = f"{specimen_id}: {field_count} fields"', 'description = f"{label}, channel {channel_name}"','print(description)'],
      why:"Create label, add the channel to it, then display description.",
      gap:'description = f"{specimen_id}: {field_count} fields, channel {___}"',word:"channel_name",
      broken:'description = f"{specimen_id}: {channel_name} fields, channel {field_count}"',
      bug:"The number and channel are swapped. Fix the description.",
      hint:"Put field_count before the word fields. Insert channel_name at the end.",
      success:"The field count and the channel both follow each new image.",
      next:"Compare replicates", goal:"control | replicate 2 | fields=6",
      task:"Use the three inputs to save this experiment label in summary.",
      clue:"Keep replicate as a word. Put {replicate} after it to insert the number."
    },
    {
      title:"Measure a segment",target:"30 µm",
      write:"Convert pixels to micrometres. Save the length in segment_um.",
      order:["pixels = segment_pixels","segment_um = pixels / scale_px_per_um","print(segment_um)"],
      why:"Set pixels before using it. Display the length after the conversion.",
      gap:"segment_um = segment_pixels ___ scale_px_per_um",word:"/",
      broken:"segment_um = segment_pixels * scale_px_per_um",
      bug:"The result is too large. Fix the conversion.",
      hint:"This scale is pixels per micrometre. Divide pixels by that scale.",
      success:"The measured length is in micrometres. A zero-pixel segment stays at zero.",
      next:"Track movement", goal:"12 µm in 2 min · 6 µm/min",
      task:"Find displacement_um, then speed_um_per_min for the moving object.",
      clue:"Divide pixels by calibration first. Then divide that distance by elapsed minutes."
    },
    {
      title:"Read a number",target:"12.5 · float",
      write:"Convert the text to a number in measurement_um. Save its type name in type_name.",
      order:["measurement_um = float(measurement_text)","type_name = type(measurement_um).__name__","print(type_name)"],
      why:"Convert the text before asking for the number’s type. Print the name last.",
      gap:"measurement_um = ___(measurement_text)\ntype_name = type(measurement_um).__name__",word:"float",
      broken:"measurement_um = str(measurement_text)\ntype_name = type(measurement_um).__name__",
      bug:"The measurement is still text. Keep its decimal part.",
      hint:"float converts numeric text. type(value).__name__ gives the type as a word.",
      success:"Python can now calculate with this measurement, including values like 3e-2.",
      next:"Inspect a data row",goal:"['int', 'float', 'bool']",
      task:"Store each input’s type name in a list called type_labels, in the order shown.",
      clue:"A list looks like [a, b, c]. Replace each item with type(input_name).__name__."
    },
    {
      title:"Fix a name",target:"plate03: 4 fields",
      write:"Use the exact input names to save the label in result.",
      order:["plate = plate_id",'result = f"{plate}: {field_count} fields"',"print(result)"],
      why:"Define plate first so Python can use it in result. Print result last.",
      gap:'result = f"{___}: {field_count} fields"',word:"plate_id",
      broken:'result = f"{plateid}: {field_count} fields"',
      bug:"Python can’t find plateid. Match the input name.",
      hint:"The underscore in plate_id is part of the name.",
      success:"Both plate labels use the supplied identifier.",
      next:"Recover a distance",goal:"8 µm",
      task:"Save the distance in distance_um. Check the spelling of both pixel inputs.",
      clue:"Divide pixels by pixels_per_um. Both names use the plural."
    },
    {
      title:"Check the length",target:"6 characters + help text",
      write:"Save len’s help text in documentation_line and the ID length in sample_length.",
      order:["documentation_line = len.__doc__","print(documentation_line)","sample_length = len(sample_id)"],
      why:"Save the help text, display it, then count the characters.",
      arrange:"Show the help text before counting the characters.",
      gap:"documentation_line = len.__doc__\nsample_length = ___(sample_id)",word:"len",
      broken:'documentation_line = len.__doc__\nsample_length = len("sample_id")',
      bug:"This counts the letters in a variable name. Count the ID instead.",
      hint:"Read len.__doc__ for the help text. Pass sample_id to len without quotes.",
      success:"The ID length changes with the input. You also retrieved the real help text.",
      next:"Measure a change",goal:"8.2 + help text",
      task:"Save abs’s help text in doc_head and the magnitude of signed_change in absolute_change.",
      clue:"Use abs.__doc__ for the help text. abs(value) returns the distance from zero."
    },
    {
      title:"Count exophers",target:"18 exophers",
      write:"In this simulation, each field has current_count exophers. Save the total across multiplier fields in current_total.",
      order:["per_group = current_count","current_total = per_group * multiplier","print(current_total)"],
      why:"Read the current count before multiplying it. Print the new total last.",
      gap:"current_total = current_count ___ multiplier",word:"*",
      broken:"current_total = 18",
      bug:"This always gives 18. Make it work for every group size.",
      hint:"Multiply the two input variables each time the code runs.",
      success:"The program recalculates the total, including when a field has no exophers.",
      next:"Correct the count",goal:"10 exophers per field",
      task:"Correct the simulated exopher count by adding adjustment to baseline. Divide by the number of fields (scale). Save the mean in adjusted_value.",
      clue:"Put the sum in parentheses so both counts are divided by scale."
    },
    {
      title:"Build a report",target:"N2_P03 | 5 fields | 12.0 um | channel GFP",
      write:"Calculate width_um and its type name type_name. Build summary as shown and print it.",
      hint:"Divide width_pixels by pixels_per_um. Get type(width_um).__name__, then insert the width and labels into an f-string.",
      success:"Your report combines a calibrated length, a field count and a channel."
    },
    {
      title:"Try fresh data",target:"WT_R23 / 7 fields / 17.0 um / GFP",
      write:"Calculate physical_span_um and its type name report_type. Build report_line as shown and print it.",
      hint:"Divide span_px by px_per_um. Use type(physical_span_um).__name__ and join the values with spaced slashes.",
      success:"You wrote a new report from scratch using unfamiliar inputs."
    }
  ];
  function exercise(goal, n, stage, review=false) {
    const m=missions[n], transfer=stage===6;
    const phase=goal.phases[transfer || n===8 ? "prove":"apply"];
    const cases=phase.public_checks.slice();
    // Two chapter examples share identical types. A third checks real inspection.
    if(n===3 && transfer) cases.push({inputs:{count_value:3.5,fraction_value:1,qc_flag:"ok"},
      assertions:["type_labels == ['float','int','str']"]});
    if(n===4 && transfer) cases.push({inputs:{pixels:33,pixels_per_um:2},assertions:["distance_um == 16.5"]});
    if(n===6 && transfer) cases.push({inputs:{baseline:5,adjustment:0,scale:2},assertions:["adjusted_value == 2.5"]});
    let target=transfer?m.goal:m.target;
    if(review && (transfer || n>=7)){
      cases.push(cases.shift());
      target=["mutC_P17 | 11 observations","heat | replicate 11 | fields=1","5 µm in 4 min · 1.25 µm/min",
        "['int', 'float', 'bool']","9 µm","3 + help text","3 exophers per field",
        "ced1_P07 | 0 fields | 0.0 um | channel mCherry","ced1_R01 / 2 fields / 6.5 um / DAPI"][n];
    }
    return {cases, title:transfer?m.next:m.title, target,
      prompt:transfer?m.task:m.write, hint:transfer?m.clue:m.hint,
      print:transfer ? null : ({0:"report",7:"summary",8:"report_line"})[n]};
  }
  function expectedLine(n,v){
    const number=x=>Number.isInteger(x)?x.toFixed(1):String(x);
    if(n===0)return v.specimen+": "+v.fields+" fields";
    if(n===7)return [v.specimen_id,v.field_count+" fields",number(v.width_pixels/v.pixels_per_um)+" um","channel "+v.channel_name].join(" | ");
    return [v.record_id,v.field_total+" fields",number(v.span_px/v.px_per_um)+" um",v.stain].join(" / ");
  }
  function diagnose(n,task,results) {
    for(let i=0;i<task.cases.length;i++){
      const item=results[i], fixture=task.cases[i];
      if(!item) throw Error("The checks stopped early. Try running again.");
      const error=item.traceback?.trim().split("\n").pop();
      const failed=item.checks.find(c=>!c.passed);
      const missing=(error||failed?.error||"").match(/NameError: name '(\w+)'/);
      if(error && missing)return "Python can’t find "+missing[1]+". Check its spelling or define it before using it.";
      if(error?.includes("SyntaxError"))return "Python couldn’t read this line. Check quotes, brackets and punctuation. "+error;
      if(error)return error;
      if(missing)return "Save the result in "+missing[1]+" using =. Printing alone won’t store it.";
      if(failed){
        if(i>0 && !task.phase && n===3 && failed.expression?.includes("type_labels"))return "The types changed on another data row. Get the type of each input with type(value).__name__.";
        if(i>0)return "The first example passed. Check this input too: "+Object.entries(fixture.inputs).map(([k,v])=>k+" = "+literal(v)).join(", ")+". Use the variables each time.";
        if(!task.phase && (failed.expression?.includes("type_name")||failed.expression?.includes("report_type")))return "The number passed. Save its type name as text using type(value).__name__.";
        if(/\{[a-zA-Z_]\w*\}/.test(item.stdout))return "Python printed the braces literally. Put f before the opening quote to insert the values.";
        if(task.print && /^(report |summary |report_line )/.test(failed.expression))return "Check the format. Match every space, separator and unit in the target.";
        return task.hint;
      }
      if(task.print && !item.stdout.split(/\r?\n/).includes(expectedLine(n,fixture.inputs)))
        return "The stored value passed. Print "+task.print+" to show the full report on its own line.";
    }
    return "";
  }
  function literal(value){
    return typeof value==="boolean"?(value?"True":"False"):JSON.stringify(value);
  }
  function schedule(record,now,independent){
    record.streak=independent ? Math.min((record.streak||0)+1,3) : 0;
    const days=[1,3,7,14][record.streak];
    record.due=now+days*86400000;
    return days;
  }
  globalThis.QuestSteps={missions,stages,exercise,diagnose,schedule,literal};
})();

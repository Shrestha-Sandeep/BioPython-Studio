// Run from the repository root with Node and Python 3.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import vm from "node:vm";
const read=path=>readFileSync(path,"utf8");
const ctx=vm.createContext({});
for(const file of ["arcade-code-builder","arcade-discovery","quest-steps"])
  vm.runInContext(read("src/"+file+".js"),ctx);
const src=read("src/quest.js");
new vm.Script(src);
const extra=vm.runInContext(src.slice(src.indexOf("  const slot ="),src.indexOf("  const saveKey"))+"\nextra",ctx);
const {missions,exercise,diagnose,schedule}=ctx.QuestSteps;
const builder=ctx.BioPythonCodeBuilder;
const chapter=JSON.parse(read("content/p01/lesson.json"));
const goals=[...chapter.goals,chapter.capstone,chapter.review];
const answers=[
  'outcome = f"{sample} | {observed} observations"',
  'summary = f"{condition} | replicate {replicate} | fields={count}"',
  'displacement_um = displacement_pixels / calibration_px_per_um\nspeed_um_per_min = displacement_um / interval_minutes',
  'type_labels = [type(count_value).__name__, type(fraction_value).__name__, type(qc_flag).__name__]',
  'distance_um = pixels / pixels_per_um',
  'doc_head = abs.__doc__\nabsolute_change = abs(signed_change)',
  'adjusted_value = (baseline + adjustment) / scale',
  'width_um = width_pixels / pixels_per_um\ntype_name = type(width_um).__name__\nsummary = f"{specimen_id} | {field_count} fields | {width_um} um | channel {channel_name}"\nprint(summary)',
  'physical_span_um = span_px / px_per_um\nreport_type = type(physical_span_um).__name__\nreport_line = f"{record_id} / {field_total} fields / {physical_span_um} um / {stain}"\nprint(report_line)'
];
const jobs=[];
for(const [i,g] of goals.entries()){
  const m=missions[i];
  const add=(stage,code,pass=true,review=false)=>jobs.push({i,stage,code,pass,task:exercise(g,i,stage,review)});
  if(i<7){
    const prediction=ctx.BioPythonDiscovery.catalog[g.id];
    assert.ok(prediction.feedback[prediction.correct]);
    const p=builder.catalog[g.id+":apply"]||extra[i];
    const solution=builder.assemble(p,p.slots.map(s=>s.answer));
    add(1,solution);add(2,m.order.join("\n"));add(3,m.gap.replace("___",m.word));
    add(4,m.broken,false);add(4,solution);add(5,solution);add(6,answers[i]);
    if(i===0){add(5,solution.split("\n")[0],false);add(5,'report="N2_P03: 6 fields"\nprint(report)',false);}
    if(i===3)add(6,"type_labels=['int','float','bool']",false);
    if(i===6)add(6,"adjusted_value=(baseline+adjustment)//scale",false);
  }else{
    add(5,answers[i]);add(5,answers[i].split("\n").slice(0,-1).join("\n"),false);
  }
  add(i<7?6:5,answers[i],true,true);
}
const python=String.raw`
import io, contextlib, traceback, json, sys
all_results=[]
for job in json.load(sys.stdin):
    results=[]
    for case in job["task"]["cases"]:
        env=case["inputs"].copy()
        out=io.StringIO()
        checks=[]
        error=""
        try:
            with contextlib.redirect_stdout(out):
                exec(job["code"],env)
            for check in case["assertions"]:
                try: checks.append(dict(expression=check,passed=bool(eval(check,env))))
                except Exception: checks.append(dict(expression=check,passed=False,error=traceback.format_exc()))
        except Exception: error=traceback.format_exc()
        results.append(dict(stdout=out.getvalue(),traceback=error,checks=checks))
    all_results.append(results)
print(json.dumps(all_results))
`;
const p=spawnSync(process.env.PYTHON || (process.platform==="win32"?"python":"python3"),["-c",python],{input:JSON.stringify(jobs),encoding:"utf8"});
assert.equal(p.status,0,p.stderr || String(p.error));
const results=JSON.parse(p.stdout);
jobs.forEach(({i,stage,code,task,pass},j)=>{
  const error=diagnose(i,task,results[j]);
  if(i===0 && stage===4 && !pass)assert.match(error,/opening quote/);
  assert.equal(!error,pass,JSON.stringify({i,stage,code,error}));
});
const r={};
for(const days of [1,3,7,14,14,1]){
  schedule(r,0,days!==1);
  assert.equal(r.due,days*86400000);
}
console.log(jobs.length+" programs checked on "+results.flat().length+" input sets. Review schedule passed.");

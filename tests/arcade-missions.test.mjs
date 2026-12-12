import test from "node:test";
import assert from "node:assert/strict";
import "../src/arcade-missions.js";
const m=globalThis.BioPythonMissions;
test("three complete connected mission paths",()=>{
 assert.equal(m.missions.length,3);
 for(const mission of m.missions){
  assert.equal(mission.steps.length,5);
  assert.equal(new Set(mission.steps.map(x=>x.id)).size,5);
  for(const s of mission.steps){
   const answer=s.correct??(s.kind==="counts"?"reviewed":s.kind==="segmentation"?[80,100,150]:[30,50,75]);
   assert.equal(m.assess(s,answer),true);
   assert.equal(m.assess(s,null),false);
  }
  assert.ok(m.summary(mission.id).rows.length);
  assert.ok(m.scripts[mission.id].includes("print"));
 }
});
test("exopher QC, segmentation IoU and group-level classification are data-derived",()=>{
 const r=m.exopherReport();
 assert.deepEqual(r.totals,[["W01","WT",3],["W02","WT",1],["W03","mutant",6]]);
 assert.deepEqual(r.excluded,["W04"]);
 assert.deepEqual(r.groups,{WT:{n:2,mean:2},mutant:{n:1,mean:6}});
 assert.equal(m.segmentation(80).iou,6/7);
 assert.equal(m.segmentation(100).iou,5/6);
 assert.equal(m.segmentation(150).iou,2/6);
 assert.deepEqual(m.classify(.5),{tp:1,fp:0,tn:1,fn:0,accuracy:1});
 assert.deepEqual(m.classify(.75),{tp:0,fp:0,tn:1,fn:1,accuracy:.5});
});

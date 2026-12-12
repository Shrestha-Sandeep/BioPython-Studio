import test from "node:test";
import assert from "node:assert/strict";
import "../src/arcade-discovery.js";
const d=globalThis.BioPythonDiscovery;
test("all choice activities have valid answer and feedback",()=>{
 for(const a of Object.values(d.catalog)){
  if(a.kind!=="choice")continue;
  assert.equal(a.choices.length,a.feedback.length);
  assert.ok(d.evaluateChoice(a,a.correct).correct);
  for(let i=0;i<a.choices.length;i++)assert.equal(d.evaluateChoice(a,i).correct,i===a.correct);
  assert.equal(d.evaluateChoice(a,-1),null);
 }
});
test("threshold metrics are inclusive, monotonic in area, and use four-neighbor connectivity",()=>{
 assert.equal(d.maskStats(0).area,48);
 assert.equal(d.maskStats(0).regions,1);
 assert.equal(d.maskStats(100).regions,2);
 assert.equal(d.maskStats(255).area,0);
 assert.equal(d.maskStats(255).regions,0);
 for(let t=1;t<=255;t++)assert.ok(d.maskStats(t).area<=d.maskStats(t-1).area);
});

test("ordered and multiple-choice interactions use exact answers",()=>{
 for(const a of Object.values(d.catalog)){
  if(a.kind==="order"){assert.equal(d.assess(a,a.solution),true);assert.equal(d.assess(a,[...a.solution].reverse()),false);}
  if(a.kind==="select"||a.kind==="pixels"){assert.equal(d.assess(a,[...a.correct].reverse()),true);assert.equal(d.assess(a,[]),false);assert.equal(d.assess(a,a.correct.concat(a.correct[0])),false);}
 }
});
test("trimming, mask overlap and classification are derived from data",()=>{
 assert.equal(d.trimQuality(20).sequence,"ACGTA");assert.equal(d.trimQuality(0).end,8);assert.equal(d.trimQuality(40).end,0);
 assert.equal(d.overlapStats(0).iou,1);assert.equal(d.overlapStats(4).iou,0);
 assert.deepEqual(d.classifierStats(.5),{tp:3,fp:1,tn:3,fn:1,sensitivity:.75,specificity:.75});
 assert.equal(d.groupStats(["A","C"]).valid,true);assert.equal(d.groupStats([]).valid,false);assert.equal(d.groupStats(["A","B","C","D"]).valid,false);
});

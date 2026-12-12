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

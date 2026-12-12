import test from "node:test";
import assert from "node:assert/strict";
import "../src/arcade-navigator.js";
const n=globalThis.BioPythonNavigator;
test("recommendation starts with chosen focus and resumes missions",()=>{
 assert.equal(n.recommend("image").id,"segmentation");
 assert.equal(n.recommend("python").id,"P01-G01");
 assert.equal(n.recommend("models").id,"ml");
 assert.equal(n.recommend("sequence").id,"N01-G01");
 assert.equal(n.recommend("image",{}, {segmentation:"Completed",exopher:"2/5 explored"}).id,"exopher");
});
test("recommendations distinguish changed-input transfer from practice",()=>{
 const r={"P01-G01:apply":{status:"practice_passed"}};
 assert.equal(n.recommend("python",r).review,true);
 r["P01-G01:prove"]={status:"practice_passed"};
 assert.equal(n.recommend("python",r).id,"P01-G02");
});
test("old guided work is suggested for review",()=>{
 const now=Date.parse("2026-12-12T10:00:00Z");
 const r={"I05-G04:prove":{status:"guided",last_attempt:"2026-12-10T10:00:00Z"}};
 assert.equal(n.recommend("image",r,{segmentation:"Completed"},now).id,"I05-G04");
});
test("a completed route does not manufacture mastery",()=>{
 const r={},m={};for(const i of n.tracks.python.items){if(i.type==="mission")m[i.id]="Completed";else r[i.id+":prove"]={status:"practice_passed",last_attempt:"2026-12-12T10:00:00Z"};}
 assert.equal(n.recommend("python",r,m,Date.parse("2026-12-12T10:00:00Z")),null);
});

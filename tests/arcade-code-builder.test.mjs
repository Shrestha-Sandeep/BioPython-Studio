import test from "node:test";
import assert from "node:assert/strict";
import "../src/arcade-code-builder.js";
const b=globalThis.BioPythonCodeBuilder;
test("all scaffolds have valid selectable blanks",()=>{
 for(const [key,p] of Object.entries(b.catalog)){
  assert.ok(p.slots.length);
  assert.equal(b.assemble(p,[]),null);
  const good=p.slots.map(s=>s.answer);
  const code=b.assemble(p,good);
  assert.ok(code&&!code.includes("___")&&!code.includes("{{"));
  assert.equal(b.clean(p,["not a choice"])[0],null);
  for(let i=0;i<p.slots.length;i++){
   assert.equal(new Set(b.options(p,i,key)).size,3);
   assert.ok(b.options(p,i,key).includes(p.slots[i].answer));
   assert.ok(p.template.includes("{{"+i+"}}"));
  }
 }
});
test("threshold phases deliberately distinguish strict and inclusive cutoffs",()=>{
 const a=b.catalog["I05-G04:apply"],v=b.catalog["I05-G04:prove"];
 assert.ok(b.assemble(a,a.slots.map(s=>s.answer)).includes(" > "));
 assert.ok(b.assemble(v,v.slots.map(s=>s.answer)).includes(" >= "));
});

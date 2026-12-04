import assert from "node:assert/strict"
import { test } from "node:test"
import { discover, mutate, preferProgram, rng, score, validateProgram, type Program } from "../src/genesis/evolution.mjs"
import { resolveRules, withDeliveryProgram } from "../src/game/rules/config.ts"
import { replayWorld } from "../src/genesis/experiment.ts"
import { district } from "../tools/balance/scenario.ts"
import { fixture } from "../tools/balance/verify/fixture.ts"

test("bounded programs reject invalid code and protect arithmetic",()=>{
  for(const invalid of [["eval"],["add"],[Infinity],[1,2],Array(49).fill(1)]) assert.throws(()=>validateProgram(invalid))
  assert.equal(score(validateProgram([1,0,"div"]),{site:false,distance:0}),0)
  const random=rng(11)
  let p:Program=["fill"]
  for(let i=0;i<5000;i++){
    p=mutate(p,p,random)
    assert.deepEqual(validateProgram(p),p)
    assert(Number.isFinite(score(p,{site:false,distance:20,fill:.5,count:4})))
  }
})
test("research is reproducible, budgeted and has acyclic ancestry",()=>{
  const evaluate=(p:Program|null)=>p===null?0:score(p,{site:false,distance:20,fill:.3,count:4})
  const opt={seed:15,rounds:100,firms:4,budget:12}
  const a=discover(evaluate,opt)
  assert.deepEqual(a,discover(evaluate,opt))
  assert(a.archive.length>0)
  assert.equal(a.wallets.reduce((x,y)=>x+y,0)+a.archive.length,48)
  for(const r of a.archive) assert(r.parents.every(id=>id<r.id))
})
test("adoption is isolated and construction priority is retained",()=>{
  const base=resolveRules(), original:Program=["distance"], rules=withDeliveryProgram(base,original)
  assert.equal(base.deliveryProgram,undefined)
  assert(Object.isFrozen(rules.deliveryProgram))
  assert.equal(preferProgram(original,{site:false,distance:100},{site:true,distance:1}),false)
  assert.equal(preferProgram(original,{site:false,distance:100},{site:false,distance:1}),true)
  assert.throws(()=>withDeliveryProgram(base,["add"]))
})
test("native checkpoint forks replay deterministically without mutating the source",()=>{
  const rules=resolveRules()
  const scenario=district("genesis-test",[1,1,1,1],["market","market"],false,rules)
  const town=fixture(scenario,rules)
  const world={name:scenario.name,charter:scenario.charter,snapshot:town.snapshot()}
  const before=JSON.stringify(world.snapshot)
  const base=replayWorld(world,null,5)
  assert.deepEqual(base,replayWorld(world,null,5))
  const candidate=replayWorld(world,["distance"],5)
  assert.deepEqual(candidate,replayWorld(world,["distance"],5))
  assert.equal(JSON.stringify(world.snapshot),before)
  assert(candidate.foodCoverage>=0&&candidate.foodCoverage<=1)
})

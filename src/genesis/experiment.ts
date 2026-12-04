import { headless, type Snapshot } from "../game/headless.ts"
import type { CharterValue } from "../game/content/index.ts"
import { resolveRules, withDeliveryProgram } from "../game/rules/config.ts"
import { discover, type Program } from "./evolution.mjs"

export interface World { readonly name:string; readonly charter:CharterValue; readonly snapshot:Snapshot }
export interface Outcome { readonly world:string; readonly foodCoverage:number; readonly worstCoverage:number; readonly finalCoins:number; readonly survived:boolean }
const coverage = (s:Snapshot):number => {
  let fed=0,total=0
  for(const e of s.entities) {
    const h=e.components["Town/House"]
    if(!h || e.components["Town/Site"] || e.components["Town/Rising"]) continue
    total+=h.residents
    if(h.food>0 && !e.components["Town/Burning"]) fed+=h.residents
  }
  return total>0?fed/total:0
}

/** Run each candidate in a fresh native runtime from the same saved state. */
export function replayWorld(world:World, program:Program|null, seconds:number):Outcome {
  if(!Number.isSafeInteger(seconds)||seconds<5||seconds>600||seconds%5!==0) throw Error("seconds must be a multiple of 5 in [5,600]")
  const rules=resolveRules()
  const town=headless(world.charter,{rules:program===null?rules:withDeliveryProgram(rules,program)})
  town.restore(structuredClone(world.snapshot))
  let sum=0,worst=1
  for(let t=0;t<seconds;t+=5) {
    town.run(5)
    const c=coverage(town.snapshot())
    sum+=c;worst=Math.min(worst,c)
  }
  const end=town.snapshot()
  return {world:world.name,foodCoverage:sum/(seconds/5),worstCoverage:worst,finalCoins:end.resources["Town/Treasury"].coins,survived:end.resources["Town/Fate"].state==="playing"}
}
const utility=(results:readonly Outcome[])=>results.reduce((sum,r)=>sum+(r.survived?0.7*r.foodCoverage+0.3*r.worstCoverage:-1),0)/results.length

export function experiment(train:readonly World[], validation:readonly World[], holdout:readonly World[], options:{seed:number;rounds:number;firms:number;budget:number;seconds:number}) {
  const all=[...train,...validation,...holdout]
  if(!train.length||!validation.length||!holdout.length||new Set(all.map(w=>w.name)).size!==all.length||new Set(all.map(w=>JSON.stringify(w.snapshot))).size!==all.length) throw Error("Use distinct nonempty world partitions")
  const run=(worlds:readonly World[],p:Program|null)=>worlds.map(w=>replayWorld(w,p,options.seconds))
  const research=discover(p=>utility(run(train,p)),options)
  const validationBase=run(validation,null), holdoutBase=run(holdout,null)
  const candidate=research.winner
  const validationCandidate=candidate?run(validation,candidate.program):null
  // Holdout never selects the winner; it is only a final report.
  const eligible=(base:readonly Outcome[],trial:readonly Outcome[])=>utility(trial)>utility(base)+1e-6&&trial.every((r,i)=>r.survived&&r.worstCoverage>=base[i]!.worstCoverage&&r.finalCoins>=base[i]!.finalCoins)
  const accepted=validationCandidate!==null&&eligible(validationBase,validationCandidate)
  const holdoutCandidate=accepted&&candidate?run(holdout,candidate.program):null
  return {version:1,options,research,validation:{baseline:validationBase,candidate:validationCandidate,accepted},holdout:{baseline:holdoutBase,candidate:holdoutCandidate,passed:holdoutCandidate!==null&&eligible(holdoutBase,holdoutCandidate)},program:holdoutCandidate!==null&&candidate&&eligible(holdoutBase,holdoutCandidate)?candidate.program:null}
}

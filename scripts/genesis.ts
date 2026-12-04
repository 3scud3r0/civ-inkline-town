/** Usage: node --experimental-strip-types scripts/genesis.ts train.json validation.json holdout.json [rounds] [seconds] [seed]
 * Each JSON input is an array of {name,charter,snapshot} from native worlds.
 * Stdout is a portable experiment report; stderr is reserved for errors.
 */
import { readFileSync } from "node:fs"
import { experiment, type World } from "../src/genesis/experiment.ts"
const [train,validation,holdout,rounds="12",seconds="30",seed="1"]=process.argv.slice(2)
if(!train||!validation||!holdout) throw Error("Usage: node --experimental-strip-types scripts/genesis.ts train.json validation.json holdout.json [rounds] [seconds] [seed]")
const load=(path:string):World[]=>{
  const data:unknown=JSON.parse(readFileSync(path,"utf8"))
  if(!Array.isArray(data)||data.some(w=>!w||typeof w.name!=="string"||!w.charter||!w.snapshot)) throw Error("Invalid world array: "+path)
  return data as World[]
}
console.log(JSON.stringify(experiment(load(train),load(validation),load(holdout),{seed:Number(seed),rounds:Number(rounds),firms:4,budget:Number(rounds),seconds:Number(seconds)}),null,2))

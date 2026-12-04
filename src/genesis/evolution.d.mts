export type Opcode = "fill"|"distance"|"count"|"site"|"neg"|"abs"|"add"|"sub"|"mul"|"div"|"min"|"max"
export type Program = readonly (Opcode|number)[]
export interface Candidate { readonly site:boolean; readonly distance:number; readonly fill?:number; readonly count?:number }
export interface Discovery { id:number; firm:number; parents:number[]; program:Program; value:number }
export function validateProgram(p:unknown):Program
export function score(p:Program,x:Candidate):number
export function rng(seed:number):(n:number)=>number
export function mutate(p:Program,q:Program,random:(n:number)=>number):Program
export function discover(evaluate:(p:Program|null)=>number,options?:{seed?:number;rounds?:number;firms?:number;budget?:number}):{baseline:number;archive:Discovery[];wallets:number[];winner:Discovery|null}
export function preferProgram(p:Program,c:Candidate,b:Candidate|null):boolean

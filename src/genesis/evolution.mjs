// CIV Genesis: bounded, deterministic stack programs. No eval, IO, loops or host access.
export function validateProgram(p) {
  if (!Array.isArray(p) || p.length < 1 || p.length > 48) throw Error("Invalid program length");
  let depth=0;
  for(const op of p) {
    if(typeof op==="number") { if(!Number.isFinite(op)||Math.abs(op)>16) throw Error("Invalid constant"); depth++; }
    else if(["fill","distance","count","site"].includes(op)) depth++;
    else if(["neg","abs"].includes(op)) {if(depth<1) throw Error("Stack underflow");}
    else if(["add","sub","mul","div","min","max"].includes(op)) {if(depth<2) throw Error("Stack underflow");depth--;}
    else throw Error("Invalid opcode");
  }
  if(depth!==1) throw Error("Invalid final stack");
  return Object.freeze([...p]);
}

export function score(p,x) {
  const stack=[];
  const bound=v=>Math.max(-1e6,Math.min(1e6,v));
  for(const op of p) {
    if(typeof op==="number") stack.push(op);
    else if(op==="fill") stack.push(bound(x.fill??0));
    else if(op==="distance") stack.push(bound(x.distance/64));
    else if(op==="count") stack.push(bound((x.count??0)/4));
    else if(op==="site") stack.push(Number(x.site));
    else if(op==="neg"||op==="abs"){const a=stack.pop();stack.push(op==="neg"?-a:Math.abs(a));}
    else {const b=stack.pop(),a=stack.pop();stack.push(bound(op==="add"?a+b:op==="sub"?a-b:op==="mul"?a*b:op==="div"?(Math.abs(b)<1e-9?0:a/b):op==="min"?Math.min(a,b):Math.max(a,b)));}
  }
  return stack[0];
}

export function rng(seed) {
  let state=seed>>>0;
  return n=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return Math.floor((((t^(t>>>14))>>>0)/4294967296)*n);};
}

export function mutate(p,q,random) {
  const leaf=()=>["fill","distance","count","site",-2,-1,0,0.5,1,2][random(10)];
  const bin=()=>["add","sub","mul","div","min","max"][random(6)];
  const i=random(p.length),op=p[i];
  let out=[...p];
  switch(random(5)){
    case 0: out[i]=typeof op==="number"||["fill","distance","count","site"].includes(op)?leaf():["neg","abs"].includes(op)?["neg","abs"][random(2)]:bin();break;
    case 1: out.splice(i+1,0,leaf(),bin());break;
    case 2: out.push(["neg","abs"][random(2)]);break;
    case 3: out=[...p,...q,bin()];break;
    default: out=[leaf()];break;
  }
  try{return validateProgram(out);}catch{return validateProgram([leaf()]);}
}

export function discover(evaluate, options={}) {
  const {seed=1, rounds=32, firms=4, budget=12}=options;
  if(![seed,rounds,firms,budget].every(Number.isSafeInteger)||seed<0||seed>0xffffffff||rounds<1||rounds>10000||firms<1||firms>128||budget<1||budget>10000) throw Error("Invalid research options");
  const random=rng(seed), archive=[], seen=new Set(), wallets=Array(firms).fill(budget), best=Array(firms).fill(null);
  const baseline=evaluate(null);
  if(!Number.isFinite(baseline)) throw Error("Invalid baseline");
  for(let k=0;k<rounds;k++){
    const firm=k%firms;if(wallets[firm]<1)continue;
    const parent=best[firm], partner=archive.length?archive[random(archive.length)]:null;
    const program=mutate(parent?.program??["fill","neg"],partner?.program??["distance","neg"],random);
    const key=JSON.stringify(program);if(seen.has(key))continue;
    wallets[firm]--;seen.add(key);
    const value=evaluate(program);if(!Number.isFinite(value))throw Error("Invalid experiment result");
    const record={id:archive.length+1,firm,parents:[...new Set([parent?.id,partner?.id].filter(x=>x!==undefined))],program,value};
    archive.push(record);
    if(!parent||value>parent.value)best[firm]=record;
  }
  const ranked=[...archive].sort((a,b)=>b.value-a.value||a.program.length-b.program.length||a.id-b.id);
  return {baseline,archive,wallets,winner:ranked[0]&&ranked[0].value>baseline?ranked[0]:null};
}

export function preferProgram(p,c,b) {
  if(b===null)return true;
  // Construction retains its priority; learned code only ranks feasible peers.
  if(c.site!==b.site)return c.site;
  const a=score(p,c),z=score(p,b);
  return a>z||(a===z&&c.distance<b.distance);
}

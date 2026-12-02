function hash(text){
  let h=2166136261;
  for(const char of String(text)){h^=char.codePointAt(0);h=Math.imul(h,16777619);}
  return h>>>0;
}

export function createRandom(seed){
  let state=hash(seed);
  const next=()=>{
    state=state+0x6D2B79F5>>>0;
    let t=Math.imul(state^state>>>15,state|1);
    t^=t+Math.imul(t^t>>>7,t|61);
    return ((t^t>>>14)>>>0)/4294967296;
  };
  const int=(min,max)=>min+Math.floor(next()*(max-min+1));
  const shuffle=list=>{
    const result=[...list];
    for(let n=result.length-1;n>0;n--){const k=int(0,n);[result[n],result[k]]=[result[k],result[n]];}
    return result;
  };
  return {next,int,shuffle,chance:p=>next()<p,pick:list=>list[int(0,list.length-1)]};
}

export const newSeed=()=>Math.floor(Math.random()*36**6).toString(36).padStart(6,'0');

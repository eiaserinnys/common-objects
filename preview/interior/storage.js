const KEY='common-objects.interior.v1',KEPT=12;

function read(){
  try{return JSON.parse(localStorage.getItem(KEY))||{scenes:[]};}
  catch{return {scenes:[]};}
}

function write(data){
  try{localStorage.setItem(KEY,JSON.stringify(data));return true;}
  catch{return false;}
}

export const lastSeed=()=>read().last;
export const savedScene=seed=>read().scenes.find(([key])=>key===seed)?.[1];
export const rememberSeed=seed=>write({...read(),last:seed});
export function saveSeedScene(seed,text){
  const others=read().scenes.filter(([key])=>key!==seed);
  return write({last:seed,scenes:[[seed,text],...others].slice(0,KEPT)});
}

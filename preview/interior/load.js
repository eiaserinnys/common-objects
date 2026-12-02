const BATCH=24;

async function read(url){
  const response=await fetch(url);
  if(!response.ok)throw Error(response.status+' '+url);
  return response.json();
}

export const loadRoomTypes=async url=>(await read(url)).rooms;

export async function loadAssets(url,progress){
  const {assets:entries}=await read(url),list=[];
  for(let n=0;n<entries.length;n+=BATCH){
    list.push(...await Promise.all(entries.slice(n,n+BATCH).map(entry=>typeof entry==='string'?read(new URL(entry,url)):entry)));
    if(typeof entries[0]==='string')progress(list.length,entries.length);
  }
  return new Map(list.filter(a=>a.parts).map(a=>[a.id,a]));
}

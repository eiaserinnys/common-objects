import {transform,point} from '../geometry.js';
import {childRect} from './place.js';

function localBox(asset,instance){
  const r=childRect(asset,instance.state,0);
  return {min:[r.x0,r.bottom,r.z0],max:[r.x1,r.height,r.z1]};
}

export function boxCorners(asset,instance){
  const {min,max}=localBox(asset,instance),m=transform(instance.position,instance.rotation,instance.scale);
  return [0,1,2,3,4,5,6,7].map(n=>point(m,[n&1?max[0]:min[0],n&2?max[1]:min[1],n&4?max[2]:min[2]]));
}

function slab(origin,direction,min,max){
  let near=0,far=Infinity;
  for(let k=0;k<3;k++){
    const a=(min[k]-origin[k])/direction[k],b=(max[k]-origin[k])/direction[k];
    near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
  }
  return near<=far?near:null;
}

function hitInstance(ray,asset,instance){
  const r=transform([0,0,0],instance.rotation);
  const inverse=v=>[0,1,2].map(k=>(r[k*4]*v[0]+r[k*4+1]*v[1]+r[k*4+2]*v[2])/instance.scale[k]);
  const box=localBox(asset,instance);
  const pad=[0,1,2].map(k=>Math.max(0,.06-(box.max[k]-box.min[k]))/2);
  return slab(inverse(ray.origin.map((v,k)=>v-instance.position[k])),inverse(ray.direction),box.min.map((v,k)=>v-pad[k]),box.max.map((v,k)=>v+pad[k]));
}

export function descendsFrom(byId,instance,ancestor){
  for(let i=instance;i;){
    const parent=(i.attachment||i.mount)?.parentId;
    if(parent===ancestor)return true;
    i=byId.get(parent);
  }
  return false;
}

export function pickInstance(ray,instances,assets,hidden,walls=[]){
  const hits=instances.filter(i=>!hidden.has(i.id)).map(instance=>({instance,t:hitInstance(ray,assets.get(instance.assetId),instance)}))
    .filter(h=>h.t!==null).sort((a,b)=>a.t-b.t);
  if(!hits.length)return null;
  const byId=new Map(instances.map(i=>[i.id,i]));
  const best=hits.find(h=>descendsFrom(byId,h.instance,hits[0].instance.id))||hits[0];
  const blocked=walls.some(w=>{const t=slab(ray.origin,ray.direction,w.min,w.max);return t!==null&&t<hits[0].t-.15;});
  return blocked?null:{instance:best.instance,t:best.t,point:ray.origin.map((v,k)=>v+ray.direction[k]*best.t)};
}

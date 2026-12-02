import {createInstance,act,placementLocked} from '../model.js';
import {resolveAttachments} from '../attachments.js';
import {STRUCTURAL_ASSETS} from './rooms.js';
import {createRandom} from './random.js';
import {planeHit} from './camera.js';
import {descendsFrom} from './pick.js';
import {
  SIDES,centre,interiorOf,roleOf,round,footprintRect,occupancyOf,nearestFloorSpot,mountPose,fixtureFits,
  alongRange,hangPosition,openSurfaces,placeOnSupport,childRect,
} from './place.js';

const GRID=.05,TURN=Math.PI/2;

export const isStructural=instance=>STRUCTURAL_ASSETS.includes(instance.assetId);
export const canDelete=instance=>!isStructural(instance);
export const canMove=(asset,instance)=>!isStructural(instance)&&!placementLocked(asset,instance);
export const canRotate=(asset,instance)=>canMove(asset,instance)&&!instance.mount;

const find=(list,id)=>list.find(i=>i.id===id);
const snap=(v,step=GRID)=>round(Math.round(v/step)*step);
const turn=yaw=>{const next=(yaw+TURN)%(Math.PI*2);return next>Math.PI+1e-9?next-Math.PI*2:next;};
const nextId=instances=>'object-'+(1+Math.max(0,...instances.map(i=>Number(i.id.split('-').at(-1))||0)));

function keepInside(plan,asset,instance){
  const rect=footprintRect(asset,instance);
  for(const [k,low,high,half] of [[0,rect.x0,rect.x1,plan.width/2],[2,rect.z0,rect.z1,plan.depth/2]]){
    if(low<-half)instance.position[k]=round(Math.ceil((instance.position[k]-half-low)/GRID-1e-6)*GRID);
    else if(high>half)instance.position[k]=round(Math.floor((instance.position[k]+half-high)/GRID+1e-6)*GRID);
  }
}

function resolveAround(instances,assets,id){
  const byId=new Map(instances.map(i=>[i.id,i]));
  const involved=new Set(instances.filter(i=>i.id===id||descendsFrom(byId,i,id)));
  for(const start of [...involved])
    for(let i=byId.get((start.attachment||start.mount)?.parentId);i;i=byId.get((i.attachment||i.mount)?.parentId))involved.add(i);
  const resolved=new Map(resolveAttachments([...involved],assets).map(i=>[i.id,i]));
  return instances.map(i=>resolved.get(i.id)||i);
}

export function moveInstance(plan,instances,assets,id,x,z,y){
  const next=structuredClone(instances),target=find(next,id);
  delete target.attachment;delete target.mount;
  target.position=[snap(x),y??target.position[1],snap(z)];
  keepInside(plan,assets.get(target.assetId),target);
  return resolveAround(next,assets,id);
}

function fittedOffset(parent,surface,child,asset,yaw,world){
  const c=Math.cos(parent.rotation[1]),s=Math.sin(parent.rotation[1]);
  const dx=world[0]-parent.position[0],dz=world[1]-parent.position[2];
  const wanted=[c*dx-s*dz,s*dx+c*dz],local=childRect(asset,child.state,yaw);
  const {rect}=surface;
  if(wanted[0]<rect.x0||wanted[0]>rect.x1||wanted[1]<rect.z0||wanted[1]>rect.z1)return null;
  const low=[rect.x0-local.x0+.002,rect.z0-local.z0+.002],high=[rect.x1-local.x1-.002,rect.z1-local.z1-.002];
  if(low[0]>high[0]||low[1]>high[1]||local.height>surface.headroom)return null;
  return wanted.map((v,k)=>round(Math.min(high[k],Math.max(low[k],v))));
}

export function dropProp(plan,instances,assets,id,ray,grab,hidden=new Set()){
  const byId=new Map(instances.map(i=>[i.id,i])),child=byId.get(id),asset=assets.get(child.assetId);
  const candidates=[];
  for(const parent of instances){
    if(parent.id===id||hidden.has(parent.id)||descendsFrom(byId,parent,id))continue;
    for(const surface of openSurfaces(assets.get(parent.assetId),parent)){
      const hit=planeHit(ray,parent.position[1]+surface.surface.height);
      if(!hit)continue;
      const yaw=child.rotation[1]-parent.rotation[1];
      const offset=fittedOffset(parent,surface,child,asset,yaw,[hit.point[0]+grab[0],hit.point[2]+grab[1]]);
      if(offset)candidates.push({t:hit.t,attachment:{parentId:parent.id,surfaceId:surface.surface.id,offset,yaw}});
    }
  }
  for(const {attachment} of candidates.sort((a,b)=>a.t-b.t)){
    const next=structuredClone(instances),target=find(next,id);
    delete target.mount;target.attachment=attachment;
    try{return resolveAround(next,assets,id);}catch{continue;}
  }
  const floor=planeHit(ray,0);
  return floor?moveInstance(plan,instances,assets,id,floor.point[0]+grab[0],floor.point[2]+grab[1],0):instances;
}

export function rotateInstance(plan,instances,assets,id){
  const next=structuredClone(instances),target=find(next,id),asset=assets.get(target.assetId);
  if(!canRotate(asset,target))throw Error('돌릴 수 없습니다');
  if(target.attachment){
    const parent=find(next,target.attachment.parentId);
    const surface=openSurfaces(assets.get(parent.assetId),parent).find(s=>s.surface.id===target.attachment.surfaceId);
    const yaw=turn(target.attachment.yaw);
    const offset=surface&&fittedOffset(parent,surface,target,asset,yaw,[target.position[0],target.position[2]]);
    if(!offset)throw Error('받침이 좁아 돌릴 수 없습니다');
    target.attachment={...target.attachment,yaw,offset};
  }else{
    target.rotation[1]=turn(target.rotation[1]);
    keepInside(plan,asset,target);
  }
  return resolveAround(next,assets,id);
}

export function removeInstance(instances,assets,id){
  const next=structuredClone(instances).filter(i=>i.id!==id);
  for(const i of next){
    if(i.attachment?.parentId===id){delete i.attachment;i.position[1]=0;}
    if(i.mount?.parentId===id)delete i.mount;
  }
  return resolveAttachments(next,assets);
}

export function runAction(instances,assets,id,actionId){
  const next=structuredClone(instances),target=find(next,id);
  act(assets.get(target.assetId),target,actionId);
  return resolveAttachments(next,assets);
}

export const roomAt=(plan,x,z)=>plan.rooms.find(({rect:r})=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1);
const roomDistance=({rect:r},[x,z])=>Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.z0-z,0,z-r.z1));
const roomsByDistance=(plan,near)=>[...plan.rooms].sort((a,b)=>roomDistance(a,near)-roomDistance(b,near));

function wallCandidates(asset,room,near,lowered,plan){
  const standing=side=>plan.walls.some(w=>!lowered.has(w.id)&&w.axis===side.axis&&Math.abs(w.line-room.rect[side.edge])<1e-6);
  return SIDES.flatMap(side=>{
    const [from,to]=alongRange(room,side),candidates=[];
    for(let along=from+.2;along<=to-.2;along+=.15){
      const spot=side.axis==='x'?[along,room.rect[side.edge]]:[room.rect[side.edge],along];
      candidates.push({pose:mountPose(asset,room,side,round(along)),cost:Math.hypot(spot[0]-near[0],spot[1]-near[1])+(standing(side)?0:100)});
    }
    return candidates;
  }).sort((a,b)=>a.cost-b.cost);
}

function placeInRoom(plan,instances,assets,instance,room,near,view){
  const asset=assets.get(instance.assetId),role=roleOf(asset);
  const [cx,cz]=centre(interiorOf(room)),inside=roomAt(plan,...near)===room?near:[cx,cz];
  if(role==='mount'){
    for(const {pose} of wallCandidates(asset,room,inside,view.lowered,plan)){
      const candidate={...instance,position:pose.position,rotation:[0,pose.yaw,0]};
      if(fixtureFits(asset,candidate,room,instances,assets))return candidate;
    }
    return null;
  }
  if(role==='hang'){
    for(const [x,z] of [inside,[cx,cz],[cx+1,cz],[cx-1,cz],[cx,cz+1],[cx,cz-1]]){
      const candidate={...instance,position:hangPosition(asset,x,z)};
      if(fixtureFits(asset,candidate,room,instances,assets))return candidate;
    }
    return null;
  }
  if(role==='prop'){
    const reach=i=>Math.hypot(i.position[0]-inside[0],i.position[2]-inside[1]);
    const hosts=instances.filter(i=>!view.hidden.has(i.id)&&roomAt(plan,i.position[0],i.position[2])===room&&roleOf(assets.get(i.assetId))!=='prop'&&reach(i)<2.5).sort((a,b)=>reach(a)-reach(b));
    const random=createRandom(instance.id+near.join());
    for(const host of hosts){
      const attached=placeOnSupport(random,host,instance,instances,assets);
      if(attached)return attached;
    }
  }
  const spot=nearestFloorSpot(occupancyOf(plan,instances,assets),room,asset,inside,view.facing);
  return spot&&{...instance,position:[spot.x,0,spot.z],rotation:[0,spot.yaw,0]};
}

function settle(plan,instances,assets,instance,near,view){
  let placed=null;
  for(const room of roomsByDistance(plan,near)){
    placed=placeInRoom(plan,instances,assets,instance,room,near,view);
    if(placed)break;
  }
  if(!placed){
    placed={...instance,position:[snap(near[0]),0,snap(near[1])]};
    keepInside(plan,assets.get(instance.assetId),placed);
  }
  return {instances:resolveAttachments([...structuredClone(instances),placed],assets),id:placed.id};
}

export function addAsset(plan,instances,assets,assetId,near,view){
  return settle(plan,instances,assets,createInstance(assets.get(assetId),nextId(instances)),near,view);
}

export function duplicateInstance(plan,instances,assets,id,view){
  const source=find(instances,id),copy=structuredClone(source),asset=assets.get(source.assetId);
  copy.id=nextId(instances);delete copy.attachment;delete copy.mount;
  copy.position[1]=source.attachment?0:copy.position[1];
  if(source.attachment){
    const attached=placeOnSupport(createRandom(copy.id),find(instances,source.attachment.parentId),copy,instances,assets);
    if(attached)return {instances:resolveAttachments([...structuredClone(instances),attached],assets),id:copy.id};
  }
  const near=[source.position[0],source.position[2]];
  return settle(plan,instances,assets,{...createInstance(asset,copy.id,copy.position),rotation:copy.rotation,state:copy.state},near,{...view,facing:copy.rotation[1]});
}

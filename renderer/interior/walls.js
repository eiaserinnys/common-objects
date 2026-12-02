import {transform,point} from '../geometry.js';
import {horizontalDirection} from './camera.js';
import {STRUCTURAL_ASSETS} from './rooms.js';
import {WALL_HEIGHT,WALL_HALF} from './place.js';

const LOW_WALL=.3;
const WALL_COLOR=[.9,.88,.81],OUTER_COLOR=[.83,.81,.73],CORRIDOR_COLOR=[.78,.76,.7];

export function loweredWalls(plan,camera,mode){
  if(mode==='full')return new Set();
  const [x,z]=horizontalDirection(camera);
  return new Set(plan.walls.filter(w=>!w.outward||w.outward[0]*x+w.outward[1]*z>-1e-3).map(w=>w.id));
}

const onWall=(wall,opening)=>opening.axis===wall.axis&&Math.abs(opening.line-wall.line)<1e-6&&opening.from>=wall.from-1e-6&&opening.to<=wall.to+1e-6;

export function wallBoxes(plan,lowered){
  return plan.walls.flatMap(wall=>{
    const low=lowered.has(wall.id),height=low?LOW_WALL:WALL_HEIGHT;
    const holes=(low?plan.doors:[...plan.doors,...plan.windows]).filter(o=>onWall(wall,o)).sort((a,b)=>a.from-b.from);
    const pieces=[];
    let start=wall.from;
    for(const hole of [...holes,{from:wall.to,to:wall.to}]){
      if(hole.from-start>1e-6)pieces.push([start===wall.from?start-WALL_HALF:start,hole.from===wall.to?hole.from+WALL_HALF:hole.from]);
      start=hole.to;
    }
    return pieces.map(([a,b])=>({
      min:wall.axis==='x'?[a,0,wall.line-WALL_HALF]:[wall.line-WALL_HALF,0,a],
      max:wall.axis==='x'?[b,height,wall.line+WALL_HALF]:[wall.line+WALL_HALF,height,b],
      color:wall.outward?OUTER_COLOR:WALL_COLOR,outline:true,
    }));
  });
}

const rgb=hex=>[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16)/255);

export function floorBoxes(plan){
  const box=(rect,color,outline)=>({min:[rect.x0,-.05,rect.z0],max:[rect.x1,0,rect.z1],color,outline});
  return [...plan.corridor.map(r=>box(r,CORRIDOR_COLOR,false)),...plan.rooms.map(r=>box(r.rect,rgb(r.color),true))];
}

function hostWall(plan,instance,asset){
  let spot,gap;
  if(STRUCTURAL_ASSETS.includes(asset.id)){spot=instance.position;gap=0;}
  else{
    const anchor=asset.mountAnchors?.find(a=>a.kind==='wall');
    if(!anchor)return null;
    spot=point(transform(instance.position,instance.rotation,instance.scale),anchor.position);gap=WALL_HALF;
  }
  return plan.walls.find(w=>{
    const [along,across]=w.axis==='x'?[spot[0],spot[2]]:[spot[2],spot[0]];
    return Math.abs(Math.abs(across-w.line)-gap)<.025&&along>w.from&&along<w.to;
  });
}

export function hiddenInstances(plan,instances,assets,lowered,selected){
  const byId=new Map(instances.map(i=>[i.id,i])),seen=new Map();
  const hidden=instance=>{
    if(!seen.has(instance.id)){
      const parent=byId.get((instance.mount||instance.attachment)?.parentId);
      const wall=!instance.mount&&hostWall(plan,instance,assets.get(instance.assetId));
      seen.set(instance.id,!!(wall&&lowered.has(wall.id))||!!(parent&&hidden(parent)));
    }
    return seen.get(instance.id);
  };
  return new Set(instances.filter(i=>hidden(i)&&i.id!==selected).map(i=>i.id));
}

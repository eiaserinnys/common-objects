import {createInstance} from '../model.js';
import {transform,point} from '../geometry.js';
import {instanceBounds,matches} from '../metric-state.js';
import {resolveAttachments} from '../attachments.js';
import {STRUCTURAL_ASSETS} from './rooms.js';

export const WALL_HEIGHT=2.4;
export const WALL_HALF=.06;
const INSET=.1,GAP=.04,DOOR_CLEARANCE=1.06,TALL=1.1;
const MOUNT_CENTRE=1.5,MOUNT_CLEARANCE=.1;
const QUARTER=Math.PI/2;

export const round=(v,scale=1000)=>Math.round(v*scale)/scale+0;
export const overlaps=(a,b,gap=0)=>a.x0<b.x1+gap-1e-6&&b.x0<a.x1+gap-1e-6&&a.z0<b.z1+gap-1e-6&&b.z0<a.z1+gap-1e-6;
const within=(a,b)=>a.x0>=b.x0-1e-6&&a.x1<=b.x1+1e-6&&a.z0>=b.z0-1e-6&&a.z1<=b.z1+1e-6;
const overlaps3=(a,b)=>overlaps(a,b)&&a.y0<b.y1-1e-6&&b.y0<a.y1-1e-6;
const shift=(rect,x,z)=>({x0:rect.x0+x,x1:rect.x1+x,z0:rect.z0+z,z1:rect.z1+z});
export const area=r=>(r.x1-r.x0)*(r.z1-r.z0);
export const centre=r=>[(r.x0+r.x1)/2,(r.z0+r.z1)/2];
export const interiorOf=room=>({x0:room.rect.x0+INSET,x1:room.rect.x1-INSET,z0:room.rect.z0+INSET,z1:room.rect.z1-INSET});

function boxOf(points){
  const axis=k=>points.map(p=>p[k]);
  return {x0:Math.min(...axis(0)),x1:Math.max(...axis(0)),y0:Math.min(...axis(1)),y1:Math.max(...axis(1)),z0:Math.min(...axis(2)),z1:Math.max(...axis(2))};
}
function corners({min,max},matrix){
  return [0,1,2,3,4,5,6,7].map(n=>point(matrix,[n&1?max[0]:min[0],n&2?max[1]:min[1],n&4?max[2]:min[2]]));
}
const turned=(yaw,position=[0,0,0])=>transform(position,[0,yaw,0]);

export function footprintRect(asset,instance){
  const matrix=transform(instance.position,instance.rotation,instance.scale);
  return boxOf(asset.footprint.map(([x,z])=>point(matrix,[x,0,z])));
}
const restBox=(asset,instance)=>boxOf(corners(asset.bounds,transform(instance.position,instance.rotation,instance.scale)));
const footprintAt=(asset,yaw)=>boxOf(asset.footprint.map(([x,z])=>point(turned(yaw),[x,0,z])));

const defaults=new WeakMap();
export function defaultBounds(asset){
  if(!defaults.has(asset))defaults.set(asset,instanceBounds(asset,createInstance(asset,'probe')));
  return defaults.get(asset);
}

export function roleOf(asset){
  if(asset.interior?.role)return asset.interior.role;
  const anchor=asset.mountAnchors?.[0];
  if(anchor)return anchor.kind==='soffit'?'hang':'mount';
  const {min,max}=defaultBounds(asset),wide=Math.max(max[0]-min[0],max[2]-min[2]);
  if(wide<=.6&&max[1]<=.6)return 'prop';
  return wide>=1||max[1]>=1.4?'wall':'free';
}

export const standsOnFloor=(asset,instance)=>!instance.attachment&&!instance.mount&&!STRUCTURAL_ASSETS.includes(asset.id)&&!asset.mountAnchors?.length&&instance.position[1]<.001;

function doorZones(plan){
  return plan.doors.map(d=>d.axis==='x'
    ?{x0:d.from,x1:d.to,z0:d.line-DOOR_CLEARANCE,z1:d.line+DOOR_CLEARANCE}
    :{x0:d.line-DOOR_CLEARANCE,x1:d.line+DOOR_CLEARANCE,z0:d.from,z1:d.to});
}
const windowShades=plan=>plan.windows.map(w=>w.axis==='x'
  ?{x0:w.from,x1:w.to,z0:w.line-.45,z1:w.line+.45}
  :{x0:w.line-.45,x1:w.line+.45,z0:w.from,z1:w.to});

export function occupancyOf(plan,instances,assets,except){
  return {
    rects:instances.filter(i=>i.id!==except&&standsOnFloor(assets.get(i.assetId),i)).map(i=>footprintRect(assets.get(i.assetId),i)),
    zones:doorZones(plan),shades:windowShades(plan),
  };
}

export function fitsFloor(occupancy,room,asset,rect){
  return within(rect,interiorOf(room))
    &&!occupancy.rects.some(other=>overlaps(rect,other,GAP))
    &&!occupancy.zones.some(zone=>overlaps(rect,zone))
    &&!(asset.bounds.max[1]>TALL&&occupancy.shades.some(shade=>overlaps(rect,shade)));
}

export const SIDES=[
  {axis:'x',edge:'z0',sign:1,yaw:0},{axis:'x',edge:'z1',sign:-1,yaw:Math.PI},
  {axis:'z',edge:'x0',sign:1,yaw:QUARTER},{axis:'z',edge:'x1',sign:-1,yaw:-QUARTER},
];

function againstWall(random,room,asset,side){
  const inner=interiorOf(room),local=footprintAt(asset,side.yaw);
  const along=side.axis==='x'?['x0','x1']:['z0','z1'];
  const low=inner[along[0]]-local[along[0]]+.002,high=inner[along[1]]-local[along[1]]-.002;
  if(high<low)return null;
  const choice=random.next();
  const a=choice<.2?low:choice<.4?high:low+random.next()*(high-low);
  const across=inner[side.edge]-local[side.edge]+side.sign*.002;
  const [x,z]=side.axis==='x'?[a,across]:[across,a];
  return {x,z,yaw:side.yaw};
}

function inMiddle(random,room,asset,attempt){
  const inner=interiorOf(room),wide=inner.x1-inner.x0>=inner.z1-inner.z0;
  const long=asset.dimensions[0]>=asset.dimensions[2];
  const yaw=(wide===long?0:QUARTER)+(random.chance(.5)?Math.PI:0)+(attempt>8?QUARTER:0);
  const [cx,cz]=centre(inner),[lx,lz]=centre(footprintAt(asset,yaw)),spread=Math.min(1,attempt/12);
  return {x:cx-lx+(random.next()-.5)*(inner.x1-inner.x0)*spread,z:cz-lz+(random.next()-.5)*(inner.z1-inner.z0)*spread,yaw};
}

function acrossRoom(random,room,asset){
  const inner=interiorOf(room),side=random.pick(SIDES);
  const yaw=side.axis==='x'?QUARTER:0,local=footprintAt(asset,yaw);
  const span=side.axis==='x'?['x0','x1']:['z0','z1'];
  const a=inner[span[0]]+(inner[span[1]]-inner[span[0]])*(.3+random.next()*.4);
  const across=inner[side.edge]-local[side.edge];
  const [x,z]=side.axis==='x'?[a,across]:[across,a];
  return {x,z,yaw};
}

export function findFloorSpot(random,occupancy,room,asset,role){
  for(let attempt=0;attempt<30;attempt++){
    const spot=role==='partition'?acrossRoom(random,room,asset)
      :role==='center'||role==='free'&&random.chance(.2)?inMiddle(random,room,asset,attempt)
      :againstWall(random,room,asset,random.pick(SIDES));
    if(!spot)continue;
    const rounded={x:round(spot.x),z:round(spot.z),yaw:spot.yaw};
    if(fitsFloor(occupancy,room,asset,shift(footprintAt(asset,rounded.yaw),rounded.x,rounded.z)))return rounded;
  }
  return null;
}

export function nearestFloorSpot(occupancy,room,asset,near,yaw){
  const inner=interiorOf(room),candidates=[];
  for(const turn of [yaw,yaw+QUARTER]){
    const local=footprintAt(asset,turn);
    for(let x=inner.x0-local.x0;x<=inner.x1-local.x1+1e-9;x+=.1)
      for(let z=inner.z0-local.z0;z<=inner.z1-local.z1+1e-9;z+=.1)candidates.push({x:round(x+.002),z:round(z+.002),yaw:turn,cost:Math.hypot(x-near[0],z-near[1])+(turn===yaw?0:.5)});
  }
  candidates.sort((a,b)=>a.cost-b.cost);
  return candidates.find(c=>fitsFloor(occupancy,room,asset,shift(footprintAt(asset,c.yaw),c.x,c.z)))||null;
}

export function seatSpots(table,tableAsset,seatAsset,sides){
  const rect=footprintRect(tableAsset,table),spots=[];
  for(const side of sides){
    const local=footprintAt(seatAsset,side.yaw),horizontal=side.axis==='x';
    const from=horizontal?rect.x0:rect.z0,length=(horizontal?rect.x1:rect.z1)-from;
    const count=Math.max(1,Math.floor(length/.65));
    for(let n=0;n<count;n++){
      const a=from+(n+.5)*length/count-centre(local)[horizontal?0:1];
      const across=side.sign>0?rect[side.edge]-.06-local[horizontal?'z1':'x1']:rect[side.edge]+.06-local[horizontal?'z0':'x0'];
      spots.push({x:round(horizontal?a:across),z:round(horizontal?across:a),yaw:side.yaw});
    }
  }
  return spots;
}

function mountHeight(asset){
  const {min,max}=asset.bounds;
  return asset.interior?.mountHeight
    ??Math.min(MOUNT_CENTRE-(min[1]+max[1])/2,WALL_HEIGHT-MOUNT_CLEARANCE-max[1])+asset.mountAnchors[0].position[1];
}

export function mountPose(asset,room,side,along){
  const anchor=asset.mountAnchors[0],face=room.rect[side.edge]+side.sign*WALL_HALF,height=mountHeight(asset);
  const target=side.axis==='x'?[along,height,face]:[face,height,along];
  const offset=point(turned(side.yaw),anchor.position);
  return {position:target.map((v,k)=>round(v-offset[k],1e6)),yaw:side.yaw};
}

export function fixtureFits(asset,instance,room,instances,assets){
  const box=restBox(asset,instance);
  return within(box,{x0:room.rect.x0+WALL_HALF-.02,x1:room.rect.x1-WALL_HALF+.02,z0:room.rect.z0+WALL_HALF-.02,z1:room.rect.z1-WALL_HALF+.02})
    &&box.y1<=WALL_HEIGHT+1e-6
    &&!instances.some(other=>other.id!==instance.id&&overlaps3(box,restBox(assets.get(other.assetId),other)));
}

export const alongRange=(room,side)=>side.axis==='x'?[room.rect.x0,room.rect.x1]:[room.rect.z0,room.rect.z1];

export function hangPosition(asset,x,z){
  return [round(x),round(WALL_HEIGHT-asset.mountAnchors[0].position[1],1e6),round(z)];
}

export function openSurfaces(asset,instance){
  const available=(asset.supportSurfaces||[]).filter(s=>matches(s.availableWhen,instance.state));
  const extent=s=>boxOf(s.polygon.map(([x,z])=>[x,0,z]));
  return available.filter(s=>!s.id.includes('seat')).map(surface=>{
    const rect=extent(surface);
    const above=available.filter(o=>o.height>surface.height+.01&&overlaps(rect,extent(o))).map(o=>o.height-surface.height-.03);
    return {surface,rect,headroom:Math.min(WALL_HEIGHT-instance.position[1]-surface.height,...above)};
  });
}

const shapes=new WeakMap();
export function childRect(asset,state,yaw){
  if(!shapes.has(asset))shapes.set(asset,new Map());
  const cache=shapes.get(asset),key=yaw+JSON.stringify(state);
  if(!cache.has(key)){
    const {min,max}=instanceBounds(asset,{position:[0,0,0],rotation:[0,yaw,0],scale:[1,1,1],state});
    cache.set(key,{x0:min[0],x1:max[0],z0:min[2],z1:max[2],bottom:min[1],height:max[1]});
  }
  return cache.get(key);
}

export function placeOnSupport(random,parent,child,instances,assets){
  const childAsset=assets.get(child.assetId),surfaces=random.shuffle(openSurfaces(assets.get(parent.assetId),parent));
  for(const {surface,rect,headroom} of surfaces){
    const yaw=random.chance(.25)?(random.chance(.5)?QUARTER:-QUARTER):0,local=childRect(childAsset,child.state,yaw);
    const low=[rect.x0-local.x0+.005,rect.z0-local.z0+.005],high=[rect.x1-local.x1-.005,rect.z1-local.z1-.005];
    if(Math.abs(local.bottom)>1e-8||local.height>headroom||high[0]<low[0]||high[1]<low[1])continue;
    const taken=instances.filter(i=>i.attachment?.parentId===parent.id&&i.attachment.surfaceId===surface.id)
      .map(i=>shift(childRect(assets.get(i.assetId),i.state,i.attachment.yaw),...i.attachment.offset));
    for(let attempt=0;attempt<14;attempt++){
      const offset=low.map((v,k)=>round(v+random.next()*(high[k]-v)));
      if(taken.some(other=>overlaps(shift(local,...offset),other,.02)))continue;
      const attached={...child,attachment:{parentId:parent.id,surfaceId:surface.id,offset,yaw}};
      try{return resolveAttachments([{...parent,attachment:undefined,mount:undefined},attached],assets)[1];}
      catch{continue;}
    }
  }
  return null;
}

export const switchMount=door=>({parentId:door.id,surfaceId:'switch-jamb',anchorId:'back',offset:[0,0]});
export const blindMount=window=>({parentId:window.id,surfaceId:'blind-header',anchorId:'back',offset:[0,0]});

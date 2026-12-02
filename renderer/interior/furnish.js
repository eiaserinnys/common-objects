import {createInstance} from '../model.js';
import {resolveAttachments} from '../attachments.js';
import {ROOM_TYPES} from './rooms.js';
import {
  SIDES,area,centre,interiorOf,roleOf,round,footprintRect,occupancyOf,findFloorSpot,fitsFloor,
  seatSpots,mountPose,fixtureFits,alongRange,hangPosition,openSurfaces,placeOnSupport,switchMount,blindMount,
} from './place.js';

const MOST=25,LEAST=8,COVERAGE=.42;

function placer(random,plan,room,assets,instances,usage,nextId){
  const own=[];
  const keep=instance=>{instances.push(instance);own.push(instance);usage.set(instance.assetId,(usage.get(instance.assetId)||0)+1);return instance;};
  const make=(asset,position,yaw=0)=>{const instance=createInstance(asset,nextId(),position);instance.rotation[1]=yaw;return instance;};
  const preferred=list=>list.map(asset=>({asset,rank:(usage.get(asset.id)||0)+random.next()*1.6})).sort((a,b)=>a.rank-b.rank).map(e=>e.asset);
  const mounted=(asset,binding)=>{
    const instance={...make(asset,[0,0,0]),mount:binding};
    const parent=instances.find(i=>i.id===binding.parentId);
    return keep(resolveAttachments([{...parent,mount:undefined},instance],assets)[1]);
  };
  const occupancy=()=>occupancyOf(plan,instances,assets);
  const floor=(asset,role=roleOf(asset))=>{
    const spot=findFloorSpot(random,occupancy(),room,asset,role);
    return spot&&keep(make(asset,[spot.x,0,spot.z],spot.yaw));
  };
  const onWall=(asset,preferredAlong)=>{
    for(let attempt=0;attempt<24;attempt++){
      const near=attempt===0&&preferredAlong;
      const side=near?near.side:random.pick(SIDES),[from,to]=alongRange(room,side);
      const pose=mountPose(asset,room,side,near?near.along:round(from+.3+random.next()*(to-from-.6)));
      const candidate=make(asset,pose.position,pose.yaw);
      if(fixtureFits(asset,candidate,room,instances,assets))return keep(candidate);
    }
    return null;
  };
  const hung=asset=>{
    const beam=own.find(i=>i.assetId==='architecture-beam-bay');
    if(beam)return mounted(asset,{parentId:beam.id,surfaceId:'soffit',anchorId:'top',offset:[0,0]});
    const targets=own.filter(i=>roleOf(assets.get(i.assetId))==='center').map(i=>i.position);
    const [cx,cz]=centre(interiorOf(room));
    for(const [x,,z] of [...targets,[cx,0,cz],[cx+.8,0,cz-.8],[cx-.8,0,cz+.8]]){
      const candidate=make(asset,hangPosition(asset,x,z));
      if(fixtureFits(asset,candidate,room,instances,assets))return keep(candidate);
    }
    return null;
  };
  const onSupport=asset=>{
    for(const parent of random.shuffle(own.filter(i=>openSurfaces(assets.get(i.assetId),i).length))){
      if(roleOf(assets.get(parent.assetId))==='prop')continue;
      const attached=placeOnSupport(random,parent,make(asset,[0,0,0]),instances,assets);
      if(attached)return keep(attached);
    }
    return null;
  };
  const withSeats=pair=>{
    const table=assets.get(pair.table),seat=assets.get(pair.seat),role=roleOf(table)==='center'?'center':'wall';
    for(let attempt=0;attempt<6;attempt++){
      const spot=findFloorSpot(random,occupancy(),room,table,role);
      if(!spot)return;
      const host=make(table,[spot.x,0,spot.z],spot.yaw);
      const facing=[Math.round(Math.sin(spot.yaw)),Math.round(Math.cos(spot.yaw))];
      const sides=role==='center'?SIDES:SIDES.filter(s=>s.axis===(facing[0]?'z':'x')&&s.sign!==(facing[0]||facing[1]));
      const taken=occupancy();
      taken.rects.push(footprintRect(table,host));
      const chairs=[],wanted=random.int(...pair.count);
      for(const s of random.shuffle(seatSpots(host,table,seat,sides))){
        const chair=createInstance(seat,'probe',[s.x,0,s.z]);chair.rotation[1]=s.yaw;
        const rect=footprintRect(seat,chair);
        if(chairs.length<wanted&&fitsFloor(taken,room,seat,rect)){taken.rects.push(rect);chairs.push(s);}
      }
      if(chairs.length<pair.count[0])continue;
      keep(host);
      for(const s of chairs)keep(make(seat,[s.x,0,s.z],s.yaw));
      return;
    }
  };
  return {own,preferred,mounted,floor,onWall,hung,onSupport,withSeats};
}

export function furnishRoom(random,plan,room,assets,instances,usage,nextId){
  const type=ROOM_TYPES[room.type],place=placer(random,plan,room,assets,instances,usage,nextId),{own}=place;
  const pool=type.assets.map(id=>assets.get(id)),byRole=(...roles)=>pool.filter(a=>roles.includes(roleOf(a)));
  const spacious=Math.floor(Math.max(0,area(room.rect)-30)/6);
  const quota=Math.min(MOST-1,random.int(...type.count)+Math.max(0,13-plan.rooms.length)+spacious),listed=id=>pool.some(a=>a.id===id);

  const door=instances.find(i=>i.id===plan.doors.find(d=>d.into===room.id).instanceId);
  if(listed('architecture-switch')&&random.chance(.85))place.mounted(assets.get('architecture-switch'),switchMount(door));
  const window=plan.windows.find(w=>w.into===room.id);
  if(window&&listed('architecture-blind')&&random.chance(.6))place.mounted(assets.get('architecture-blind'),blindMount(instances.find(i=>i.id===window.instanceId)));

  for(const pair of random.shuffle(type.pairs))if(random.chance(.85))place.withSeats(pair);

  const roomArea=area(interiorOf(room));
  const covered=()=>own.filter(i=>!i.mount).reduce((sum,i)=>sum+area(footprintRect(assets.get(i.assetId),i)),0);
  const furnitureLimit=Math.max(6,Math.round(quota*.55));
  for(const asset of place.preferred(byRole('wall','free','center','partition'))){
    if(own.length>=furnitureLimit)break;
    if(covered()+area(footprintRect(asset,createInstance(asset,'probe')))<=roomArea*COVERAGE)place.floor(asset);
  }

  const range=own.find(i=>i.assetId==='cooking-range');
  let fixtures=random.int(1,3);
  for(const asset of place.preferred(byRole('mount').filter(a=>!['architecture-switch','architecture-blind'].includes(a.id)))){
    if(!fixtures||own.length>=MOST)break;
    let along;
    if(asset.id==='cooking-extractor'&&range){
      const side=SIDES.find(s=>Math.cos(s.yaw-range.rotation[1])>.9);
      along={side,along:range.position[side.axis==='x'?0:2]};
    }
    if(place.onWall(asset,along))fixtures--;
  }
  for(const asset of byRole('hang'))if(random.chance(.8)&&own.length<MOST)place.hung(asset);

  const props=place.preferred(byRole('prop'));
  for(let n=0;n<Math.max(props.length*2,60)&&own.length<quota&&props.length;n++){
    const asset=props[n%props.length];
    if(!place.onSupport(asset)&&random.chance(.6))place.floor(asset,'wall');
  }
  for(const asset of place.preferred(byRole('free','wall'))){
    if(own.length>=quota-2)break;
    place.floor(asset);
  }
  const fallback=place.preferred(byRole('prop','free','wall'));
  for(let n=0;n<fallback.length*3&&own.length<LEAST;n++){
    const asset=fallback[n%fallback.length];
    if(roleOf(asset)!=='prop'||!place.onSupport(asset))place.floor(asset);
  }
  return own;
}

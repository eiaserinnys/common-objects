import {createInstance} from '../model.js';
import {createRandom} from './random.js';
import {generatePlan} from './plan.js';
import {assignRoomTypes,DOOR,WINDOW} from './rooms.js';
import {furnishRoom} from './furnish.js';
import {round} from './place.js';

function openingInstance(asset,opening){
  const middle=(opening.from+opening.to)/2;
  const position=opening.axis==='x'?[middle,0,opening.line]:[opening.line,0,middle];
  const instance=createInstance(asset,opening.instanceId,position.map(v=>round(v)));
  instance.rotation[1]=opening.yaw;
  return instance;
}

export function generateScene(seed,assets,roomTypes){
  const random=createRandom(seed),plan=generatePlan(random);
  plan.rooms=assignRoomTypes(random,plan,roomTypes);
  const instances=[
    ...plan.doors.map(d=>openingInstance(assets.get(DOOR),d)),
    ...plan.windows.map(w=>openingInstance(assets.get(WINDOW),w)),
  ];
  const usage=new Map(),roomOf={};
  let serial=0;
  for(const d of plan.doors)roomOf[d.instanceId]=d.into;
  for(const w of plan.windows)roomOf[w.instanceId]=w.into;
  for(const room of random.shuffle(plan.rooms)){
    const type=roomTypes.find(t=>t.key===room.type);
    for(const instance of furnishRoom(random,plan,room,type,assets,instances,usage,()=>'object-'+(++serial)))roomOf[instance.id]=room.id;
  }
  return {seed:String(seed),plan,instances,roomOf};
}

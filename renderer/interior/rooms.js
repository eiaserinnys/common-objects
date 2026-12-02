export const DOOR='architecture-doorway';
export const WINDOW='architecture-window';
export const STRUCTURAL_ASSETS=[DOOR,WINDOW];

export const roomMembers=(assets,key)=>[...assets.values()].filter(asset=>Array.isArray(asset.interior?.rooms)&&asset.interior.rooms.includes(key));

export function assignRoomTypes(random,plan,roomTypes){
  const types=new Map(roomTypes.map(type=>[type.key,type]));
  const others=[...types.keys()].filter(key=>key!=='lobby');
  const chosen=random.shuffle([...others,'bedroom','bathroom']).slice(0,plan.rooms.length-1);
  const area=room=>(room.rect.x1-room.rect.x0)*(room.rect.z1-room.rect.z0);
  const free=new Set(plan.rooms.filter(room=>room.id!==plan.entranceRoom));
  const assigned=new Map([[plan.entranceRoom,'lobby']]);
  for(const key of chosen.sort((a,b)=>types.get(b).minArea-types.get(a).minArea)){
    const rooms=[...free],fitting=rooms.filter(room=>area(room)>=types.get(key).minArea);
    const room=fitting.length?random.pick(fitting):rooms.sort((a,b)=>area(b)-area(a))[0];
    free.delete(room);assigned.set(room.id,key);
  }
  return plan.rooms.map(room=>{const key=assigned.get(room.id),{name,color}=types.get(key);return {...room,type:key,name,color};});
}

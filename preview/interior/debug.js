import {boxCorners} from '../../renderer/interior/pick.js';
import {isStructural,canMove} from '../../renderer/interior/edit.js';
import {roleOf} from '../../renderer/interior/place.js';

export function exposeDebug({app,canvas,pickAt,project,visibility}){
  const page=([x,y])=>{const r=canvas.getBoundingClientRect();return {x:x+r.left,y:y+r.top};};
  const reachable=(x,y)=>{
    if(x<=1||y<=1||x>=canvas.clientWidth-1||y>=canvas.clientHeight-1)return false;
    const spot=page([x,y]);
    return document.elementFromPoint(spot.x,spot.y)===canvas;
  };
  function locate(instance){
    const asset=app.assets.get(instance.assetId),see=project();
    const corners=boxCorners(asset,instance),mean=list=>[0,1,2].map(k=>list.reduce((s,p)=>s+p[k],0)/list.length);
    const middle=mean(corners),top=mean(corners.filter((_,n)=>n&2));
    for(const world of [middle,top,middle.map((v,k)=>(v+top[k])/2),...corners.map(c=>c.map((v,k)=>(v+middle[k]*3)/4))]){
      const p=see(world);
      if(p&&reachable(p.x,p.y)&&pickAt(p.x,p.y)?.instance.id===instance.id)return page([p.x,p.y]);
    }
    return null;
  }
  window.__interior={
    state(){
      const {lowered}=visibility();
      return {
        seed:app.seed,plan:JSON.stringify(app.plan.rooms.map(r=>r.rect)),rooms:app.plan.rooms.length,
        instances:app.instances.length,objects:app.instances.filter(i=>!isStructural(i)).length,
        assets:new Set(app.instances.map(i=>i.assetId)).size,selected:app.selected,
        camera:structuredClone(app.camera),wallMode:app.wallMode,loweredWalls:lowered.size,
      };
    },
    instance:id=>structuredClone(app.instances.find(i=>i.id===id)),
    instances:()=>structuredClone(app.instances),
    locate:id=>locate(app.instances.find(i=>i.id===id)),
    targets(limit=40){
      const found=[],{hidden}=visibility();
      for(const instance of app.instances){
        if(hidden.has(instance.id))continue;
        const asset=app.assets.get(instance.assetId),spot=locate(instance);
        if(spot)found.push({id:instance.id,assetId:instance.assetId,...spot,movable:canMove(asset,instance),role:roleOf(asset),floor:!instance.attachment&&!instance.mount&&instance.position[1]===0,actions:asset.actions.length});
        if(found.length>=limit)break;
      }
      return found;
    },
    emptyPoint(){
      for(let y=20;y<canvas.clientHeight;y+=24)for(let x=20;x<canvas.clientWidth;x+=24)
        if(reachable(x,y)&&!pickAt(x,y))return page([x,y]);
      return null;
    },
  };
}

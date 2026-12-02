import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createInstance,saveScene,loadScene} from '../renderer/model.js';
import {transform,point} from '../renderer/geometry.js';
import {generateScene} from '../renderer/interior/scene.js';
import {ROOM_TYPES,STRUCTURAL_ASSETS} from '../renderer/interior/rooms.js';

const root=new URL('../assets/',import.meta.url);
const read=path=>JSON.parse(readFileSync(new URL(path,root)));
const assets=new Map(read('catalog.json').assets.map(read).filter(a=>a.parts).map(a=>[a.id,a]));
const seeds=count=>Array.from({length:count},(_,n)=>'seed-'+(n+1));
const cache=new Map();
const scene=seed=>cache.get(seed)||cache.set(seed,generateScene(seed,assets)).get(seed);

function footprint(instance){
  const m=transform(instance.position,instance.rotation,instance.scale);
  const points=assets.get(instance.assetId).footprint.map(([x,z])=>point(m,[x,0,z]));
  return {x0:Math.min(...points.map(p=>p[0])),x1:Math.max(...points.map(p=>p[0])),z0:Math.min(...points.map(p=>p[2])),z1:Math.max(...points.map(p=>p[2]))};
}
const overlaps=(a,b)=>a.x0<b.x1-1e-6&&b.x0<a.x1-1e-6&&a.z0<b.z1-1e-6&&b.z0<a.z1-1e-6;
const contains=(r,x,z)=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1;
function spaceAt(plan,x,z){
  if(plan.corridor.some(r=>contains(r,x,z)))return 'corridor';
  return plan.rooms.find(r=>contains(r.rect,x,z))?.id||'outside';
}
const doorSides=door=>[-1,1].map(side=>{
  const middle=(door.from+door.to)/2;
  return door.axis==='x'?[middle,door.line+side*.3]:[door.line+side*.3,middle];
});
const standsOnFloor=instance=>!instance.attachment&&!instance.mount&&!STRUCTURAL_ASSETS.includes(instance.assetId)&&!assets.get(instance.assetId).mountAnchors?.length;

test('같은 시드는 같은 장면을, 다른 시드는 다른 평면을 만든다',()=>{
  assert.equal(JSON.stringify(generateScene('repeat',assets).instances),JSON.stringify(generateScene('repeat',assets).instances));
  const plans=seeds(5).map(seed=>JSON.stringify(scene(seed).plan.rooms.map(r=>r.rect)));
  assert.equal(new Set(plans).size,5);
});

test('방은 10~18개이고 모두 입구에서 문을 거쳐 닿는다',()=>{
  for(const seed of seeds(20)){
    const {plan}=scene(seed);
    assert.ok(plan.rooms.length>=10&&plan.rooms.length<=18,seed+' rooms '+plan.rooms.length);
    for(const door of plan.doors)assert.deepEqual(doorSides(door).map(([x,z])=>spaceAt(plan,x,z)).sort(),[...door.between].sort(),seed+' '+door.instanceId);
    const entrance=plan.doors.filter(d=>d.between.includes('outside'));
    assert.equal(entrance.length,1,seed);
    const reached=new Set(entrance[0].between);
    for(let grew=true;grew;){grew=false;for(const {between:[a,b]} of plan.doors)if(reached.has(a)!==reached.has(b)){reached.add(a).add(b);grew=true;}}
    assert.deepEqual(plan.rooms.filter(r=>!reached.has(r.id)).map(r=>r.id),[],seed);
  }
});

test('바닥 물건은 방 안에 들고 서로 겹치지 않으며 문 앞 1.0m를 비운다',()=>{
  for(const seed of seeds(20)){
    const {plan,instances,roomOf}=scene(seed),floor=instances.filter(standsOnFloor);
    const rects=floor.map(footprint);
    floor.forEach((instance,n)=>{
      const room=plan.rooms.find(r=>r.id===roomOf[instance.id]).rect,rect=rects[n],label=seed+' '+instance.id+' '+instance.assetId;
      assert.equal(instance.position[1],0,label);
      assert.ok(rect.x0>=room.x0&&rect.x1<=room.x1&&rect.z0>=room.z0&&rect.z1<=room.z1,label+' outside its room');
      for(let k=0;k<n;k++)assert.ok(!overlaps(rect,rects[k]),label+' overlaps '+floor[k].assetId);
      for(const door of plan.doors){
        const zone=door.axis==='x'?{x0:door.from,x1:door.to,z0:door.line-1,z1:door.line+1}:{x0:door.line-1,x1:door.line+1,z0:door.from,z1:door.to};
        assert.ok(!overlaps(rect,zone),label+' blocks '+door.instanceId);
      }
    });
  }
});

test('parts 있는 애셋 302개 모두에 자리가 있고 시드 40개에서 90% 이상이 놓인다',()=>{
  const listed=new Set([...STRUCTURAL_ASSETS,...Object.values(ROOM_TYPES).flatMap(type=>type.assets)]);
  assert.equal(assets.size,302);
  assert.deepEqual([...assets.keys()].filter(id=>!listed.has(id)),[]);
  assert.deepEqual([...listed].filter(id=>!assets.has(id)),[]);
  const placed=new Set(seeds(40).flatMap(seed=>scene(seed).instances.map(i=>i.assetId)));
  const missing=[...assets.keys()].filter(id=>!placed.has(id));
  assert.ok(placed.size>=assets.size*.9,'never placed: '+missing.join(', '));
});

test('생성한 가구, 문, 창은 장면 저장과 읽기를 통과한다',()=>{
  for(const seed of seeds(5)){
    const {instances}=scene(seed);
    for(const instance of instances)assert.deepEqual(Object.keys(instance).filter(k=>k!=='attachment'&&k!=='mount'),Object.keys(createInstance(assets.get(instance.assetId),'probe')),instance.assetId);
    assert.ok(instances.some(i=>i.assetId==='architecture-doorway')&&instances.some(i=>i.assetId==='architecture-window'),seed);
    assert.deepEqual(loadScene(saveScene(instances),assets),instances,seed);
  }
});

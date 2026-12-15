import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {reachableStates} from '../scripts/retail-states.mjs';import {validate} from '../scripts/validate.mjs';import {loadScene,saveScene,createInstance,act} from '../renderer/model.js';import {resolveAttachments} from '../renderer/attachments.js';import {instanceBounds,matches} from '../renderer/metric-state.js';import {mesh,worldParts,mul,transform,point} from '../renderer/geometry.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url))),raw=read('assets/guest-interior/assembly.json'),assets=new Map(raw.instances.map(i=>[i.assetId,read('assets/'+i.assetId+'/asset.json')])),scene=loadScene(JSON.stringify(raw),assets),fresh=[...assets.values()].filter(a=>a.id.startsWith('guest-')),a=id=>assets.get('guest-'+id),near=(x,y,msg)=>assert.ok(Math.abs(x-y)<1e-8,msg||`${x} != ${y}`);
function partBounds(asset,i){const matrices=worldParts(asset),root=transform(i.position,i.rotation,i.scale);return asset.parts.filter(p=>matches(p.visibleWhen,i.state)).map(p=>{const m=mul(root,matrices.get(p.id)),v=mesh(p.geometry).triangles,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],points=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));points.push(q);q.forEach((x,j)=>{min[j]=Math.min(x,min[j]);max[j]=Math.max(x,max[j]);});}return {id:p.id,min,max,points};});}
const overlap=(a,b)=>[0,1,2].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>1e-7);
test('two guest sources retain real units, centered contact origins and 4 reachable poses',()=>{
 assert.equal(fresh.length,2);let count=0;for(const aa of fresh){validate(aa);const i=createInstance(aa,aa.id),contact=partBounds(aa,i).flatMap(p=>p.points).filter(p=>Math.abs(p[1])<1e-8);for(const k of [0,2])near(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])),0,aa.id);for(const pose of reachableStates(aa)){i.state=pose.state;const b=instanceBounds(aa,i);assert.ok(b.min[1]>=-1e-8);for(const k of [0,1,2]){assert.ok(b.min[k]>=aa.bounds.min[k]-1e-8);assert.ok(b.max[k]<=aa.bounds.max[k]+1e-8);}count++;}}assert.equal(count,4);
});

test('all mixed scene endpoint pairs clear with supports and mounts resolved together',()=>{
 for(let j=0;j<scene.length;j++)for(let k=j+1;k<scene.length;k++)for(const sj of reachableStates(assets.get(scene[j].assetId)))for(const sk of reachableStates(assets.get(scene[k].assetId))){const proposed=structuredClone(scene);proposed[j].state=sj.state;proposed[k].state=sk.state;let s;try{s=resolveAttachments(proposed,assets);}catch(e){assert.ok((j===1||k===1||j===2||k===2||j===3||k===3)&&/support|contact/.test(e.message),e.message);continue;}for(const p of partBounds(assets.get(s[j].assetId),s[j]))for(const q of partBounds(assets.get(s[k].assetId),s[k]))assert.ok(!overlap(p,q),`${s[j].id}/${p.id} intersects ${s[k].id}/${q.id}`);}
});

test('actual flat decks underpin all available support regions in every pose',()=>{
 for(const aa of assets.values())for(const pose of reachableStates(aa)){const i=createInstance(aa,aa.id);i.state=pose.state;for(const surface of (aa.supportSurfaces||[]).filter(s=>matches(s.availableWhen,i.state))){const boxes=partBounds(aa,i);for(const [x,z] of surface.polygon)assert.ok(boxes.some(b=>Math.abs(b.max[1]-surface.height)<1e-8&&x>=b.min[0]-1e-8&&x<=b.max[0]+1e-8&&z>=b.min[2]-1e-8&&z<=b.max[2]+1e-8),aa.id+' phantom support');}}
});


test('all accepted action states load and all guard refusals preserve instance exactly',()=>{
 for(const aa of fresh)for(const pose of reachableStates(aa))for(const action of aa.actions){const i=createInstance(aa,'probe');i.state=structuredClone(pose.state);const before=structuredClone(i);let rejected=false;try{act(aa,i,action.id);}catch{rejected=true;}if(rejected)assert.deepEqual(i,before);else assert.deepEqual(loadScene(saveScene([i]),assets),[i]);}
});


test('every guest structural component connects to its base in each pose',()=>{
 const disconnected=[];
 for(const aa of fresh)for(const state of reachableStates(aa)){const i=createInstance(aa,'t');i.state=state.state;const parts=partBounds(aa,i);const connected=new Set([parts.findIndex(p=>p.min[1]<1e-8)]);let changed=true;while(changed){changed=false;parts.forEach((p,n)=>{if(connected.has(n))return;for(const m of connected)if([0,1,2].every(k=>Math.min(p.max[k],parts[m].max[k])-Math.max(p.min[k],parts[m].min[k])>=-1e-8)){connected.add(n);changed=true;break;}});}if(connected.size!==parts.length)disconnected.push(aa.id+' '+JSON.stringify(state.state)+' unsupported: '+parts.filter((_,n)=>!connected.has(n)).map(p=>p.id).join(','));}assert.deepEqual(disconnected,[]);
});


test('occupied hinged desk and nested paper reject disappearing supports; valid rotated scene restores exactly',()=>{let s=structuredClone(scene);act(a('secretary'),s[1],'toggle');assert.throws(()=>resolveAttachments(s,assets));s=structuredClone(scene);act(assets.get(s[2].assetId),s[2],'toggle');assert.throws(()=>resolveAttachments(s,assets));s=structuredClone(scene);s[1].rotation[1]=.2;s[1].position[0]+=.1;act(a('bed'),s[0],'toggle');s=resolveAttachments(s,assets);near(s[2].position[1],.77);near(s[3].position[1],.788);near(s[4].position[1],1.34);assert.deepEqual(loadScene(saveScene(s),assets),s);const bad=structuredClone(s);bad[2].attachment.offset=[10,0];assert.throws(()=>loadScene(saveScene(bad),assets));const copies=s.map(i=>{const c=structuredClone(i);c.id+='-copy';delete c.attachment;c.position[0]+=4;return c;});act(a('bed'),copies[0],'toggle');assert.notDeepEqual(copies[0].state,s[0].state);assert.deepEqual(loadScene(saveScene([...s,...copies]),assets),[...s,...copies]);});
test('retained whole-bed hinge and writing leaf have distinct transforms and bedroom hints',()=>{for(const aa of fresh){assert.ok(aa.interior.rooms.includes('bedroom'));for(const m of aa.motionRanges){const [p,q]=m.parts.map(id=>aa.parts.find(p=>p.id===id));assert.notDeepEqual(p.rotation,q.rotation);assert.deepEqual(p.rotationAxis,[1,0,0]);}}});

test('stowed mattress and pillow clear cabinet back inner plane',()=>{const aa=a('bed'),i=createInstance(aa,'stored'),b=partBounds(aa,i),back=b.find(p=>p.id==='case-back');for(const id of ['stored-mattress','stored-pillow'])assert.ok(b.find(p=>p.id===id).min[2]>=back.max[2]-1e-8,id);});

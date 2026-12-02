import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,cpSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {generateScene} from '../renderer/interior/scene.js';
import * as rooms from '../renderer/interior/rooms.js';
import {addAsset} from '../renderer/interior/edit.js';
import {instanceBounds} from '../renderer/metric-state.js';

const root=fileURLToPath(new URL('..',import.meta.url));
const read=path=>JSON.parse(readFileSync(join(root,'assets',path)));
const assets=new Map(read('catalog.json').assets.map(read).filter(a=>a.parts).map(a=>[a.id,a]));
const roomTypes=()=>read('interior-rooms.json').rooms;
const seeds=Array.from({length:40},(_,n)=>'seed-'+(n+1));

const fake=(base,id,room)=>({...structuredClone(assets.get(base)),id,interior:{rooms:[room]}});
const withFakes=fakes=>new Map([...assets,...fakes.map(a=>[a.id,a])]);
const unhinted=(base,id)=>{const asset={...structuredClone(assets.get(base)),id};delete asset.interior;return asset;};
function placements(scenes,id){
  return scenes.flatMap(scene=>scene.instances.filter(i=>i.assetId===id).map(i=>scene.plan.rooms.find(r=>r.id===scene.roomOf[i.id]).type));
}
function temporary(t,prefix){
  const folder=mkdtempSync(join(tmpdir(),prefix));
  t.after(()=>rmSync(folder,{recursive:true,force:true}));
  return folder;
}

test('interior.rooms만 적은 새 애셋은 코드 수정 없이 그 방에 놓이고 추가 목록의 방 칩에도 든다',()=>{
  const added=fake('kitchen-bread-box','fixture-kitchen-crock','kitchen'),all=withFakes([added]);
  const scenes=seeds.map(seed=>generateScene(seed,all,roomTypes())).filter(s=>s.plan.rooms.some(r=>r.type==='kitchen'));
  const placed=placements(scenes,added.id);
  assert.ok(placed.length>0,'never placed in '+scenes.length+' scenes with a kitchen');
  assert.deepEqual([...new Set(placed)],['kitchen']);
  assert.ok(rooms.roomMembers(all,'kitchen').includes(added));
  assert.ok(!rooms.roomMembers(all,'bedroom').includes(added));
});

test('등록부에 더한 새 방 종류가 생기고 그 방의 애셋이 놓인다',()=>{
  const added={key:'observatory',name:'관측실',color:'#9fb0c8',minArea:18,count:[12,16],pairs:[]};
  const fakes=['living-recliner','reading-atlas-stand','kitchen-bread-box'].map((base,n)=>fake(base,'fixture-observatory-'+n,added.key));
  const all=withFakes(fakes),types=[...roomTypes(),added];
  const scenes=seeds.map(seed=>generateScene(seed,all,types)).filter(s=>s.plan.rooms.some(r=>r.type===added.key));
  assert.ok(scenes.length>0,'the new room type never appeared');
  assert.deepEqual([...new Set(scenes.flatMap(s=>s.plan.rooms.filter(r=>r.type===added.key).map(r=>r.name)))],[added.name]);
  for(const asset of fakes){
    const placed=placements(scenes,asset.id);
    assert.ok(placed.length>0,asset.id+' never placed');
    assert.deepEqual([...new Set(placed)],[added.key],asset.id);
  }
});

test('interior 칸이 없는 애셋이 섞여도 장면이 생기고 그 애셋은 자동 배치되지 않는다',()=>{
  const added=unhinted('kitchen-bread-box','fixture-unhinted-crock'),all=withFakes([added]);
  const scenes=seeds.map(seed=>generateScene(seed,all,roomTypes()));
  assert.deepEqual(placements(scenes,added.id),[]);
  assert.deepEqual(roomTypes().filter(type=>rooms.roomMembers(all,type.key).includes(added)),[]);
});

test('mountHeight 없는 벽걸이는 세로 가운데 1.5m에 걸리고 키가 크면 윗면이 2.3m에서 눌린다',()=>{
  const shelf=unhinted('architecture-shelf','fixture-unhinted-shelf');
  const ladder={...unhinted('plant-cable-ladder','fixture-tall-ladder'),interior:{rooms:[]}};
  const all=withFakes([shelf,ladder]),{plan}=generateScene('seed-1',assets,roomTypes()),{rect}=plan.rooms[0];
  const hung=asset=>{
    const near=[(rect.x0+rect.x1)/2,(rect.z0+rect.z1)/2];
    const {instances}=addAsset(plan,[],all,asset.id,near,{lowered:new Set(),hidden:new Set(),facing:0});
    const {min,max}=instanceBounds(asset,instances[0]);
    return {centre:(min[1]+max[1])/2,top:max[1]};
  };
  const low=hung(shelf),tall=hung(ladder);
  assert.ok(Math.abs(low.centre-1.5)<1e-5&&low.top<=2.3+1e-5,JSON.stringify(low));
  assert.ok(Math.abs(tall.top-2.3)<1e-5&&tall.centre<1.5,JSON.stringify(tall));
});

test('validate는 interior.rooms가 없거나 등록부에 없는 방 key를 쓴 애셋을 거부한다',t=>{
  const copy=temporary(t,'interior-validate-');
  for(const path of ['package.json','scripts','renderer','assets'])cpSync(join(root,path),join(copy,path),{recursive:true,filter:from=>!from.endsWith('thumbnail.svg')});
  const target=join(copy,'assets/kitchen-bread-box/asset.json'),source=readFileSync(target,'utf8');
  const validate=()=>spawnSync(process.execPath,['scripts/validate.mjs'],{cwd:copy,encoding:'utf8'});
  const control=validate();
  assert.equal(control.status,0,control.stderr);
  for(const [label,change] of [['no interior.rooms',a=>delete a.interior],['unknown room key',a=>a.interior={rooms:['no-such-room']}]]){
    const asset=JSON.parse(source);
    change(asset);
    writeFileSync(target,JSON.stringify(asset,null,2)+'\n');
    const result=validate(),output=result.stdout+result.stderr;
    assert.notEqual(result.status,0,label+' passed validate');
    assert.match(output,/kitchen-bread-box: interior\.rooms/,label);
    assert.match(output,/docs\/asset-spec\.md/,label);
  }
});

test('발행 묶음은 방 등록부, 빌드 정보, 공유 메타를 담는다',t=>{
  const out=temporary(t,'interior-bundle-');
  execFileSync(process.execPath,[join(root,'scripts/build-interior.mjs'),'--out',out]);
  const bundled=path=>readFileSync(join(out,path),'utf8');
  const build=JSON.parse(bundled('build.json'));
  assert.equal(build.commit,execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim());
  assert.equal(build.assets,assets.size);
  assert.ok(!Number.isNaN(Date.parse(build.builtAt)),build.builtAt);
  assert.deepEqual(JSON.parse(bundled('interior-rooms.json')),read('interior-rooms.json'));
  const page=bundled('index.html');
  for(const tag of ['name="description"','property="og:title"','property="og:description"','property="og:type"'])assert.ok(page.includes('<meta '+tag+' content="'),tag);
  assert.ok(page.includes('data-assets="assets.json"')&&page.includes('data-rooms="interior-rooms.json"'));
});

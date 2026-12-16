import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
const readText=path=>readFileSync(join(root,path),'utf8');
const listFiles=folder=>readdirSync(folder,{withFileTypes:true}).flatMap(entry=>
  entry.isDirectory()?listFiles(join(folder,entry.name)):[join(folder,entry.name)]);

test('interior bundle never includes high-poly',t=>{
  const out=mkdtempSync(join(tmpdir(),'high-poly-isolation-'));
  t.after(()=>rmSync(out,{recursive:true,force:true}));
  execFileSync(process.execPath,['scripts/build-interior.mjs','--out',out],{cwd:root,stdio:'pipe'});
  const files=listFiles(out);
  assert.ok(files.length>0,'empty interior bundle');
  for(const file of files){
    const path=relative(out,file);
    assert.ok(!path.includes('high-poly'),'bundle path mentions high-poly: '+path);
    assert.ok(!readFileSync(file,'utf8').includes('high-poly'),'bundle file mentions high-poly: '+path);
  }
});

test('low-poly inputs never reference high-poly',()=>{
  const catalog=JSON.parse(readText('assets/catalog.json'));
  const files=['assets/catalog.json','assets/interior-rooms.json',
    ...catalog.assets.map(entry=>'assets/'+entry),
    'scripts/validate.mjs','scripts/build.mjs','scripts/build-interior.mjs','scripts/interior-browser-check.py'];
  for(const path of files){
    assert.ok(!readText(path).includes('high-poly'),'low-poly input mentions high-poly: '+path);
  }
});

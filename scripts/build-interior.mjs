import {cp,mkdir,rm,readFile,writeFile,readdir,stat} from 'node:fs/promises';
import {resolve,relative,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const MOST_FILES=200,MOST_BYTES=50*1024*1024;
const root=fileURLToPath(new URL('..',import.meta.url));
const source=path=>join(root,path);
const flag=process.argv.indexOf('--out'),wanted=flag<0?null:process.argv[flag+1];
if(!wanted)throw Error('usage: node scripts/build-interior.mjs --out <folder>');
const out=resolve(wanted);
if(!relative(out,root).startsWith('..'))throw Error('--out must not contain the repository: '+out);

await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
for(const path of ['preview/interior','renderer/interior','renderer/geometry.js','renderer/model.js','renderer/attachments.js','renderer/metric-state.js','LICENSE','THIRD_PARTY_NOTICES.md']){
  await mkdir(dirname(join(out,path)),{recursive:true});
  await cp(source(path),join(out,path),{recursive:true});
}

let page=await readFile(source('preview/interior.html'),'utf8');
for(const [from,to] of [['href="interior/style.css"','href="preview/interior/style.css"'],['src="interior/main.js"','src="preview/interior/main.js"'],['data-assets="../assets/catalog.json"','data-assets="assets.json"'],['data-rooms="../assets/interior-rooms.json"','data-rooms="interior-rooms.json"']]){
  if(!page.includes(from))throw Error('preview/interior.html no longer contains '+from);
  page=page.replace(from,to);
}
await writeFile(join(out,'index.html'),page);

const catalog=JSON.parse(await readFile(source('assets/catalog.json'),'utf8')),assets=[];
for(const path of catalog.assets){
  const {thumbnail,preview,...asset}=JSON.parse(await readFile(source('assets/'+path),'utf8'));
  if(asset.parts)assets.push(asset);
}
await writeFile(join(out,'assets.json'),JSON.stringify({schemaVersion:1,assets}));
await cp(source('assets/interior-rooms.json'),join(out,'interior-rooms.json'));
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
await writeFile(join(out,'build.json'),JSON.stringify({commit,assets:assets.length,builtAt:new Date().toISOString()})+'\n');

const files=(await readdir(out,{recursive:true,withFileTypes:true})).filter(e=>e.isFile());
const bytes=(await Promise.all(files.map(e=>stat(join(e.parentPath,e.name))))).reduce((sum,s)=>sum+s.size,0);
const summary=`${files.length} files, ${(bytes/1024/1024).toFixed(1)}MB, ${assets.length} assets -> ${out}`;
if(files.length>MOST_FILES||bytes>MOST_BYTES)throw Error('Bundle over the publish limit: '+summary);
console.log('Built interior bundle: '+summary);

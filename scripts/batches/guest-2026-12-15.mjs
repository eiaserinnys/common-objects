// Reproducible original metric geometry; no external source dimensions claimed.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {mesh,point,worldParts} from '../../renderer/geometry.js';
import {svgScene} from '../../renderer/svg.js';
const materials={cream:{color:[.88,.84,.72]},sage:{color:[.30,.52,.53]},wood:{color:[.64,.43,.27]},metal:{color:[.38,.43,.40]},food:{color:[.82,.62,.35]},dark:{color:[.16,.24,.20]},paper:{color:[.96,.93,.83]}};
const box=(id,size,position,material='cream',visibleWhen)=>({id,parent:null,position,rotation:[0,0,0],pivot:[0,0,0],rotationAxis:[0,1,0],joint:'fixed',state:{},geometry:{type:'box',size},material,...visibleWhen&&{visibleWhen}});
const cyl=(id,r,h,position,material='cream',visibleWhen,top=r)=>({...box(id,[],position,material,visibleWhen),geometry:{type:'cylinder',radiusBottom:r,radiusTop:top,height:h,segments:r<.04?8:16}});
const surface=(id,height,w,d)=>({id,height,polygon:[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],normal:[0,1,0],note:'Inset usable rectangle; no load rating or attachment physics.'});
const feet=(w,d,h)=>[-1,1].flatMap((x,i)=>[-1,1].map((z,j)=>box('foot-'+i+j,[.045,h,.045],[x*(w/2-.05),h/2,z*(d/2-.05)],'dark')));
const entries=[];
const add=(id,name,parts,surfaces=[],key=null,label=null,note='Static furniture; no moving joints, load certification or physics.')=>entries.push([id,name,key,label,parts,surfaces,note]);
const offsetSurface=(id,h,w,d,x=0,z=0)=>({...surface(id,h,w,d),polygon:surface(id,h,w,d).polygon.map(([a,b])=>[a+x,b+z])});


const extras={},motion={},mountSurfaces={},anchors={},configs={};
materials.steel={color:[.62,.68,.65]};materials.glass={color:[.46,.65,.70]};materials.red={color:[.78,.32,.22]};materials.green={color:[.38,.56,.28]};
const pipe=(id,r,len,pos,axis='y',mat='metal',when)=>({...cyl(id,r,len,pos,mat,when),rotation:axis==='x'?[0,0,Math.PI/2]:axis==='z'?[Math.PI/2,0,0]:[0,0,0]});
const range=(id,stateKey,axis,values,units,parts)=>motion[id]=[{stateKey,axis,values,units,parts,mode:'discrete-endpoints'}];
const transition=(id,label,requires,set,blockedMessage)=>({id,label,type:'transition',requires,set,blockedMessage});
const toggle=(id,key,label)=>({id,type:'toggle',stateKey:key,label});
// Tube joining two metric endpoints, cylinder native Y axis.
const tube=(id,a,b,r=.018,mat='metal',when)=>{const d=b.map((v,k)=>v-a[k]),len=Math.hypot(...d);return {...cyl(id,r,len,a.map((v,k)=>(v+b[k])/2),mat,when),rotation:[Math.atan2(d[2],Math.hypot(d[0],d[1])),0,-Math.atan2(d[0],d[1])]};};
const ring=(id,center,r,width,mat='dark')=>Array.from({length:24},(_,n)=>{const a=n*Math.PI/12;return {...box(id+'-'+n,[width,2*r*Math.tan(Math.PI/24)+.002,.025],[center[0],center[1]+r*Math.sin(a),center[2]+r*Math.cos(a)],mat),rotation:[-a,0,0]};});
const wheeledFeet=(w,d)=>[-1,1].flatMap((x,i)=>[-1,1].map((z,j)=>pipe('caster-'+i+j,.035,.025,[x*w/2,.035,z*d/2],'x','dark')));
const rooms={bed:['bedroom'],secretary:['bedroom','study','office']};
const bed=[box('base',[1.10,.08,.50],[0,.04,0],'dark'),...[-.525,.525].map((x,n)=>box('case-side-'+n,[.05,2.37,.50],[x,1.265,0],'wood')),box('case-back',[1,2.37,.035],[0,1.265,-.2325],'wood'),box('case-top',[1.1,.05,.5],[0,2.475,0],'wood'),pipe('pivot-axle',.035,1.05,[0,.35,.03],'x','metal')];
for(const deployed of [false,true]){const pre=deployed?'deployed':'stored',when={deployed},root={...box(pre+'-pivot',[.94,.04,.04],[0,.35,.03],'metal',when),rotation:[deployed?0:-Math.PI/2,0,0],rotationAxis:[1,0,0]};bed.push(root,{...box(pre+'-deck',[.94,.07,2],[0,0,.98],'sage',when),parent:root.id},{...box(pre+'-mattress',[.90,.16,1.93],[0,.115,.98],'cream',when),parent:root.id},{...box(pre+'-pillow',[.65,.04,.32],[0,.215,.28],'paper',when),parent:root.id});
for(const x of [-.40,.40])bed.push({...box(pre+'-leg-'+x,[.045,deployed?.315:.045,deployed?.045:.315],[x,deployed?-.1925:-.0575,deployed?1.82:1.68],'metal',when),parent:root.id});
}
add('bed','Cabinet fold-down guest bed',bed,[],'deployed','Deploy / stow guest bed','Retained mattress, deck and pillow rotate together around the horizontal axle; support legs have deployed and folded endpoints. No mattress removal, person animation, load rating, anti-tip installation, gas-spring force or swept-motion collision simulation. Freestanding illustrative cabinet requires real-world anchoring not modeled here.');range('bed','deployed',[1,0,0],[-Math.PI/2,0],'rad',['stored-pivot','deployed-pivot']);
const desk=[box('base',[.9,.08,.45],[0,.04,0],'dark'),...[-.425,.425].map((x,n)=>box('side-'+n,[.05,1.22,.45],[x,.69,0],'wood')),box('back',[.80,1.22,.035],[0,.69,-.2075],'wood'),box('top',[.9,.04,.45],[0,1.32,0],'wood'),box('lower-shelf',[.80,.03,.40],[0,.32,0],'wood'),...[-.39,.39].map((x,n)=>box('brace-anchor-'+n,[.08,.04,.04],[x,.48,.205],'metal')),box('hinge-crossbar',[.80,.05,.07],[0,.725,.21],'metal'),box('back-work-shelf',[.80,.04,.40],[0,.75,0],'wood')];
for(const open of [false,true]){const pre=open?'open':'closed',when={open},root={...box(pre+'-hinge',[.80,.03,.03],[0,.75,.225],'metal',when),rotation:[open?0:-Math.PI/2,0,0],rotationAxis:[1,0,0]};desk.push(root,{...box(pre+'-writing-leaf',[.80,.04,.55],[0,0,.275],'sage',when),parent:root.id},{...box(pre+'-handle',[.20,.03,.025],[0,-.035,.49],'metal',when),parent:root.id});for(const x of [-.36,.36])desk.push(tube(pre+'-brace-'+x,[x,.48,.205],[x,open?.73:.69,open?.70:.21],.016,'metal',when));}
add('secretary','Fold-down secretary workstation',desk,[{...offsetSurface('writing-leaf',.77,.72,.45,0,.50),availableWhen:{open:true}},surface('cabinet-top',1.34,.80,.35)],'open','Open / close writing leaf','Hinged writing leaf with retained folding-brace endpoints converts a closed cabinet into a .77 m work surface. An occupied writing leaf rejects closing. Upper top stays usable. No automatic content packing, continuous linkage dynamics, locks or load certification.');range('secretary','open',[1,0,0],[-Math.PI/2,0],'rad',['closed-hinge','open-hinge']);
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='guest-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'guest-2026-12-15',measurement:{status:'estimated',note:'Original fictional guest-room equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/guest-2026-12-15.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/guest.html'};
 Object.assign(a,configs[short]||{});
 let previous;try{previous=JSON.parse(await readFile('assets/'+id+'/asset.json'));}catch(e){if(e.code!=='ENOENT')throw e;}
 a.interior=previous?.interior||{rooms:rooms[short],role:'free'};
 a.motionRanges=motion[short]||[];
 a.installationSurfaces=(mountSurfaces[short]||[]).map(s=>({...s,position:[s.position[0]-center[0],s.position[1],s.position[2]-center[1]]}));
 a.mountAnchors=(anchors[short]||[]).map(s=>({...s,position:[s.position[0]-center[0],s.position[1],s.position[2]-center[1]]}));
 for(const action of extra){a.state[action.stateKey]=false;a.actions.push(action);}
 const matrices=worldParts(a),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const p of parts){const v=mesh(p.geometry).triangles;for(let i=0;i<v.length;i+=3){const q=point(matrices.get(p.id),v.slice(i,i+3));q.forEach((n,k)=>{min[k]=Math.min(min[k],n);max[k]=Math.max(max[k],n);});}}
 const round=n=>Math.round(n*1e9)/1e9;
 a.bounds={min:min.map(round),max:max.map(round)};a.dimensions=max.map((n,k)=>round(n-min[k]));a.footprint=[[min[0],min[2]],[max[0],min[2]],[max[0],max[2]],[min[0],max[2]]].map(p=>p.map(round));
 const dir='assets/'+id;await mkdir(dir,{recursive:true});await writeFile(dir+'/asset.json',JSON.stringify(a,null,2)+'\n');
 const camera={yaw:-.6,pitch:.6,distance:Math.max(...a.dimensions)*2.8,target:[0,a.dimensions[1]/2,0],grid:false};
 await writeFile(dir+'/thumbnail.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"><rect width="480" height="360" fill="#f0eee5"/>'+svgScene(a,[{position:[0,0,0],rotation:[0,0,0],scale:[1,1,1],state:a.state}],camera,480,360)+'</svg>\n');paths.push(id+'/asset.json');
}
const catalog=JSON.parse(await readFile('assets/catalog.json'));catalog.assets=[...catalog.assets.filter(p=>!paths.includes(p)),...paths];await writeFile('assets/catalog.json',JSON.stringify(catalog,null,2)+'\n');

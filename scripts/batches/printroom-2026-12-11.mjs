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
const rooms={folder:['office','workshop'],lectern:['office','study'],laminator:['office','workshop'],screen:['office','study']};
const folder=[...feet(.8,.72,.80),box('deck',[.8,.05,.72],[0,.825,0],'sage'),box('lower-brace',[.72,.035,.60],[0,.25,0],'metal'),box('infeed-bracket',[.58,.05,.12],[0,.8625,-.28],'metal'),box('infeed',[.62,.025,.38],[0,.88,-.37],'cream'),box('output-tray',[.62,.025,.42],[0,.71,.42],'cream'),box('output-tray-bracket',[.62,.16,.08],[0,.7775,.25],'metal'),...[-.36,.36].map((x,n)=>box('roller-housing-'+n,[.08,.34,.40],[x,1.02,0],'sage')),pipe('lower-roller',.055,.64,[0,.90,.01],'x','dark'),pipe('upper-roller',.055,.64,[0,1.015,.01],'x','metal')];
for(const closed of [false,true]){const pre=closed?'closed':'open',root={...box(pre+'-guard-hinge',[.78,.025,.025],[0,1.20,-.20],'metal',{closed}),rotation:[closed?0:-1.1,0,0],rotationAxis:[1,0,0]};folder.push(root,{...box(pre+'-guard',[.78,.025,.44],[0,0,.22],'sage',{closed}),parent:root.id});}
for(const folded of [false,true]){const when={folded},pre=folded?'folded':'flat';folder.push(box(pre+'-sample',[.40,folded?.016:.004,folded?.20:.30],[0,folded?.7305:.8945,folded?.40:-.36],'paper',when),box(pre+'-roller-marker',[.02,.015,.025],[folded?.14:-.14,1.07,.01],'wood',when));if(folded)folder.push(box('fold-edge',[.4,.016,.008],[0,.7305,.30],'wood',when));}
add('folder','Floor paper folding machine',folder,[],null,null,'Close retained guard then fold the internal sample from flat infeed to doubled output on the tray. Fixed endpoints show media transformation; no real sheet transport, arbitrary content, motor, timing or safety certification.');configs.folder={state:{closed:false,folded:false},actions:[{...toggle('toggle','closed','Close / open roller guard'),requires:{folded:false},blockedMessage:'Reset output before opening guard.'},{...toggle('fold','folded','Fold / reset sample'),requires:{closed:true},blockedMessage:'Close guard before folding.'}],stateRules:[{when:{folded:true},must:{closed:true},message:'Fold endpoint requires closed guard.'}]};range('folder','closed',[1,0,0],[-1.1,0],'rad',['open-guard-hinge','closed-guard-hinge']);
const lectern=[box('foot',[.70,.06,.55],[0,.03,0],'dark'),box('column',[.18,.70,.18],[0,.41,0],'sage'),box('lower-shelf',[.58,.025,.40],[0,.40,.03],'wood')];
for(const high of [false,true]){const y=high?1.15:.95,pre=high?'high':'low',when={high};lectern.push(box(pre+'-inner-column',[.12,y-.74,.12],[0,(y+.68)/2,0],'metal',when),box(pre+'-notes-top',[.70,.04,.50],[0,y-.02,0],'wood',when),box(pre+'-front-lip',[.70,.045,.025],[0,y+.0225,.2375],'sage',when));}
add('lectern','Height-adjustable presentation lectern',lectern,[...[[false,.95],[true,1.15]].map(([high,h])=>({...surface('notes-top',h,.64,.42),availableWhen:{high}})),offsetSurface('lower-shelf',.4125,.52,.34,0,.03)],'high','Raise / lower notes top','Notes top translates .20 m with attached objects; lower shelf stays fixed. Horizontal manuscript deck with front lip, distinct from tilted atlas support. No lift physics, load or ergonomic certification.');range('lectern','high',[0,1,0],[.95,1.15],'m',['low-notes-top','high-notes-top']);
const laminator=[...feet(.95,.65,.80),box('deck',[.95,.04,.65],[0,.82,0],'sage'),box('brace',[.84,.04,.52],[0,.25,0],'metal'),...[-.435,.435].map((x,n)=>box('side-'+n,[.08,.30,.42],[x,.99,0],'sage')),pipe('lower-roll',.055,.80,[0,.90,0],'x','dark'),box('table-brace',[.70,.06,.62],[0,.8575,0],'metal'),box('infeed-table',[.78,.025,.28],[0,.8875,-.27],'cream'),box('exit-table',[.78,.025,.32],[0,.8875,.29],'cream'),pipe('film-supply',.07,.79,[0,1.12,-.12],'x','cream')];
for(const pressed of [false,true]){const pre=pressed?'down':'up',y=pressed?1.012:1.07,when={pressed};laminator.push(pipe(pre+'-pressure-roll',.055,.80,[0,y,0],'x','metal',when),box(pre+'-pressure-lever',[.035,.16,.035],[.46,y+.03,0],'wood',when));}
for(const passed of [false,true]){const when={passed},pre=passed?'out':'in';laminator.push(box(pre+'-sheet',[.55,.006,.24],[0,.903,passed?.29:-.28],'paper',when),box(pre+'-sheet-label',[.22,.002,.06],[0,.907,passed?.29:-.28],'sage',when));if(passed)laminator.push(...[-.285,.285].map((x,n)=>box('sealed-margin-'+n,[.02,.004,.26],[x,.902,.29],'cream',when)));}
add('laminator','Wide roll laminator on integral stand',laminator,[],null,null,'Lower pressure roller before advancing the sample from infeed to exit with wider film margins. Reset sample before raising pressure. No heating, adhesion, thermal safety, continuous feed or arbitrary external media processing.');configs.laminator={state:{pressed:false,passed:false},actions:[{...toggle('toggle','pressed','Lower / raise pressure roller'),requires:{passed:false},blockedMessage:'Reset sample before releasing pressure.'},{...toggle('feed','passed','Advance / reset film sample'),requires:{pressed:true},blockedMessage:'Lower pressure roller before feeding.'}],stateRules:[{when:{passed:true},must:{pressed:true},message:'Exit sample requires pressure endpoint.'}]};range('laminator','passed',[0,0,1],[-.28,.29],'m',['in-sheet','out-sheet']);
const screen=[...[-.65,.65].map((x,n)=>box('foot-'+n,[.16,.04,.55],[x,.02,0],'dark')),box('cassette',[1.85,.13,.18],[0,.105,0],'sage'),box('mast-socket',[.07,.65,.07],[0,.455,-.06],'metal')];
for(const raised of [false,true]){const h=raised?2:.75,pre=raised?'raised':'lowered',when={raised};screen.push(box(pre+'-mast',[.04,h-.60,.04],[0,(h+.60)/2,-.06],'metal',when),box(pre+'-fabric',[1.72,h-.20,.008],[0,(h+.20)/2,0],'paper',when),box(pre+'-top-bar',[1.80,.035,.15],[0,h+.0175,0],'dark',when),...[-.87,.87].map((x,n)=>box(pre+'-border-'+n,[.025,h-.20,.012],[x,(h+.20)/2,0],'dark',when)));}
add('screen','Pull-up projection screen with rear mast',screen,[],'raised','Extend / retract projection screen','Screen extends from .75 to 2.0 m on a retained telescoping rear mast. Retracted endpoint keeps a short exposed panel. No projector, image content, light simulation, fabric physics or certified stability.');range('screen','raised',[0,1,0],[.75,2],'m',['lowered-top-bar','raised-top-bar']);
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='printroom-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'printroom-2026-12-11',measurement:{status:'estimated',note:'Original fictional printroom-room equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/printroom-2026-12-11.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/printroom.html'};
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

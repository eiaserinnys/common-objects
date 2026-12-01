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
const carrel=[...feet(1.2,.75,.73),box('worktop',[1.2,.04,.75],[0,.73,0],'wood'),box('back-screen',[1.2,.52,.035],[0,1.01,-.3575],'sage'),...[-.5825,.5825].map((x,n)=>box('side-screen-'+n,[.035,.52,.75],[x,1.01,0],'sage')),box('rear-stretcher',[1.12,.10,.035],[0,.32,-.325],'wood')];
add('carrel','Privacy reading carrel',carrel,[surface('desktop',.75,1.10,.65)],null,null,'Fixed privacy panels, work surface and open knee space. Intentionally static. No acoustic isolation, connectivity or occupancy model.');
const cart=[...wheeledFeet(.70,.46),box('bottom',[.85,.035,.58],[0,.0875,0],'wood')];
for(const x of [-.39,.39]){cart.push(box('end-post-'+x,[.035,.90,.035],[x,.555,0],'metal'),pipe('handle-'+x,.02,.48,[x,1.0,0],'z','dark'));}
for(const level of [.42,.73])for(const side of [-1,1]){const id='shelf-'+level+'-'+side;cart.push({...box(id,[.78,.025,.25],[0,level,side*.13],'wood'),rotation:[side*-.22,0,0]},{...box(id+'-lip',[.78,.06,.025],[0,level-.01,side*.255],'sage')});}
cart.push(box('spine',[.035,.50,.035],[0,.60,0],'metal'));
for(const braked of [false,true])cart.push(box(braked?'brake-down':'brake-up',[.18,.02,.08],[0,braked?.035:.065,.28],braked?'red':'dark',{braked}));cart.push(box('brake-link',[.025,.055,.08],[0,.0725,.25],'metal'));
add('book-trolley','Double-sided book trolley',cart,[surface('bottom-shelf',.105,.72,.46)],'braked','Engage / release transport brake','Opposed inclined shelves retain books against lips; end handles and lower horizontal supply deck. Brake changes pedal and locks placement controls. No rolling physics, wheel steering or book inventory.');configs['book-trolley']={placementLockWhen:{braked:true}};range('book-trolley','braked',[0,1,0],[.065,.035],'m',['brake-up','brake-down']);
const scanner=[box('base',[.64,.035,.58],[0,.0175,0],'dark'),box('bed',[.56,.025,.46],[0,.0475,.02],'cream'),box('sample',[.50,.012,.44],[0,.066,.02],'paper'),box('mast',[.045,.61,.045],[0,.34,-.25],'metal'),box('arm',[.045,.04,.34],[0,.64,-.10],'metal'),box('camera',[.14,.06,.10],[0,.61,.05],'sage'),cyl('lens',.03,.025,[0,.5675,.05],'dark'),pipe('frame-hinge',.016,.54,[0,.082,-.20],'x','metal'),box('hinge-bracket',[.045,.05,.07],[0,.085,-.225],'metal')];
for(const closed of [false,true]){const pre=closed?'down':'up',root=pre+'-rear';scanner.push({...box(root,[.52,.02,.025],[0,.082,-.20],'metal',{closed}),rotation:[closed?0:-1.15,0,0],rotationAxis:[1,0,0]},...[-.2475,.2475].map((x,n)=>({...box(pre+'-side-'+n,[.025,.02,.44],[x,0,.22],'metal',{closed}),parent:root})),{...box(pre+'-front',[.52,.02,.025],[0,0,.44],'metal',{closed}),parent:root});}
scanner.push(box('control',[.14,.025,.06],[.22,.0475,.25],'dark'));
for(const captured of [false,true])scanner.push(box(captured?'capture-ready':'capture-idle',[.07,.008,.035],[.22,.064,.25],captured?'green':'cream',{captured}));
add('scanner','Overhead document capture station',scanner,[],null,null,'Overhead camera and retained hinged compression frame over sample. Lower frame before capture indication; reset capture before opening. No transparent glazing, actual image acquisition, OCR, files, network or scanning time.');configs.scanner={state:{closed:false,captured:false},actions:[{...toggle('toggle','closed','Lower / raise compression frame'),requires:{captured:false},blockedMessage:'Reset capture indication before raising frame.'},{...toggle('capture','captured','Capture indication / reset'),requires:{closed:true},blockedMessage:'Lower compression frame before capture.'}],stateRules:[{when:{captured:true},must:{closed:true},message:'Captured endpoint requires lowered frame.'}]};range('scanner','closed',[1,0,0],[-1.15,0],'rad',['up-rear','down-rear']);
const reader=[box('foot',[.64,.045,.56],[0,.0225,0],'dark'),box('housing',[.58,.42,.30],[0,.42,-.10],'sage'),box('pedestal',[.46,.20,.30],[0,.145,-.10],'metal'),box('screen-border',[.51,.32,.025],[0,.445,.0625],'dark'),box('console',[.62,.06,.24],[0,.095,.16],'cream'),box('film-gate',[.08,.055,.07],[0,.15,.16],'metal')];
for(const x of [-.20,.20])reader.push(pipe('reel-axle-'+x,.018,.06,[x,.15,.16],'y','metal'));
for(const stepped of [false,true])for(const x of [-.20,.20]){const pre=(stepped?'next':'first')+'-'+x;reader.push(cyl(pre+'-reel',.085,.025,[x,.175,.16],'dark',{stepped}),{...box(pre+'-spoke',[.14,.008,.018],[x,.1915,.16],'steel',{stepped}),rotation:[0,stepped?Math.PI/2:0,0],rotationAxis:[0,1,0]});}
reader.push(box('film-strip',[.40,.008,.025],[0,.175,.16],'metal'));
for(const powered of [false,true])reader.push(box(powered?'screen-on':'screen-off',[.46,.27,.008],[0,.445,.079],powered?'paper':'dark',{powered}));
for(const stepped of [false,true])for(let n=0;n<5;n++)reader.push(box((stepped?'next':'first')+'-screen-line-'+n,[stepped?.22:.32,.012,.006],[stepped?.06:0,.53-n*.04,.086],'metal',{powered:true,stepped}));
add('microfilm-reader','Reel microfilm reader',reader,[],null,null,'Power illuminates an illustrative frame; advance rotates retained reel spokes and changes frame marks together. Return frame before power off. No real film transport, image retrieval, text recognition, file storage or continuous reel motion.');configs['microfilm-reader']={state:{powered:false,stepped:false},actions:[{...toggle('toggle','powered','Reader power on / off'),requires:{stepped:false},blockedMessage:'Return reference frame before powering off.'},{...toggle('advance','stepped','Advance / return reference frame'),requires:{powered:true},blockedMessage:'Power reader before advancing film.'}],stateRules:[{when:{stepped:true},must:{powered:true},message:'Advanced frame requires power.'}]};range('microfilm-reader','stepped',[0,1,0],[0,Math.PI/2],'rad',['first--0.2-spoke','next--0.2-spoke']);
const rack=[...feet(.86,.56,.20),box('base',[.86,.035,.56],[0,.2175,0],'wood'),...[-.4125,.4125].map((x,n)=>box('side-'+n,[.035,1.18,.56],[x,.825,0],'sage')),box('back',[.86,1.18,.035],[0,.825,-.2625],'wood')];
for(const h of [.85,1.20]){rack.push({...box('display-'+h,[.80,.025,.34],[0,h,0],'cream'),rotation:[.55,0,0]},box('lip-'+h,[.80,.06,.025],[0,h-.08,.16],'wood'));}
for(const out of [false,true]){const pre=out?'out':'in',z=out?.25:0,w={out};rack.push(box(pre+'-display',[.80,.035,.48],[0,.48,z],'cream',w),box(pre+'-lip',[.80,.06,.025],[0,.50,z+.2275],'wood',w));}
rack.push(...[-.38,.38].map((x,n)=>box('runner-'+n,[.025,.035,.65],[x,.45,.08],'metal')));
add('periodical-display','Pull-out periodical display',rack,[],'out','Pull out / return lower display','Two inclined front-facing display rows and retained lower pull-out tray moving .25 m. No publication contents counted; no inventory, soft-page motion or detachable shelf.');range('periodical-display','out',[0,0,1],[0,.25],'m',['in-display','out-display']);
const atlas=[box('base',[.72,.05,.56],[0,.025,0],'wood'),box('column',[.12,.80,.12],[0,.45,0],'metal'),pipe('pivot',.035,.74,[0,.87,0],'x','metal')];
for(const tilted of [false,true]){const pre=tilted?'tilted':'level',root=pre+'-deck';atlas.push({...box(root,[1.0,.035,.75],[0,.89,0],'wood',{tilted}),rotation:[tilted?.40:0,0,0],rotationAxis:[1,0,0]},{...box(pre+'-lip',[1.0,.05,.025],[0,.025,.3625],'dark',{tilted}),parent:root});}
add('atlas-stand','Tilting large-document reading stand',atlas,[{...surface('reading-deck',.9075,.90,.63),availableWhen:{tilted:false}}],'tilted','Tilt / level reading deck','Whole large-document deck and retaining lip pivot .40 rad. Horizontal attachment surface is unavailable while tilted; attached props block tilt. No slope parenting, paper deformation, friction or load certification.');range('atlas-stand','tilted',[1,0,0],[0,.40],'rad',['level-deck','tilted-deck']);
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='reading-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'reading-2026-12-01',measurement:{status:'estimated',note:'Original fictional reading-room furniture and equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/reading-2026-12-01.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/reading.html'};
 Object.assign(a,configs[short]||{});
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

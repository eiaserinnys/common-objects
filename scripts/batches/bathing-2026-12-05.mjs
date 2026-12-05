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
const rooms={bath:['bathroom'],transfer:['bathroom'],platform:['bathroom','bedroom'],basin:['bathroom']};
materials.water={color:[.45,.65,.69]};
// Side-entry vessel: three full sides and split front frame leave a real doorway.
const bath=[box('plinth',[1.50,.12,.80],[0,.06,0],'dark'),box('floor',[1.44,.10,.74],[0,.17,0],'cream'),box('back',[1.50,.69,.055],[0,.565,-.3725],'cream'),...[-.7225,.7225].map((x,n)=>box('end-'+n,[.055,.69,.8],[x,.565,0],'cream')),box('front-left',[.62,.69,.055],[-.44,.565,.3725],'cream'),box('front-right',[.28,.69,.055],[.61,.565,.3725],'cream'),box('threshold',[.60,.07,.055],[.17,.255,.3725],'metal'),box('seat',[.43,.06,.66],[-.48,.52,0],'sage'),box('seat-pedestal',[.20,.27,.40],[-.48,.355,0],'sage')];
for(const closed of [false,true]){const root={...box((closed?'closed':'open')+'-hinge',[.035,.62,.035],[-.13,.60,.3725],'metal',{closed}),rotation:[0,closed?0:-Math.PI/2,0]};bath.push(root,{...box((closed?'closed':'open')+'-door',[.58,.62,.055],[.30,0,0],'sage',{closed}),parent:root.id},{...box((closed?'closed':'open')+'-handle',[.035,.16,.065],[.53,0,.055],'dark',{closed}),parent:root.id});}
bath.push(box('water',[1.38,.018,.68],[0,.41,0],'water',{filled:true}));
add('bath','Side-entry seated bathing vessel',bath,[],null,null,'Retained door swings clear of a low threshold; close before fill depiction and drain before opening. Seated side-entry configuration, not a deep-bathtub recolor. No watertightness, temperature, drainage time, occupancy, transfer or safety certification.');configs.bath={state:{closed:false,filled:false},actions:[{...toggle('toggle','closed','Close / open side door'),requires:{filled:false},blockedMessage:'Drain the depicted water before opening the door.'},{...toggle('fill','filled','Fill / drain depiction'),requires:{closed:true},blockedMessage:'Close side door before filling.'}],stateRules:[{when:{filled:true},must:{closed:true},message:'Filled vessel requires closed door.'}]};range('bath','closed',[0,1,0],[-Math.PI/2,0],'rad',['open-hinge','closed-hinge']);
const transfer=[...feet(1.20,.64,.43),...[-.24,.24].map((z,n)=>pipe('track-'+n,.024,1.12,[0,.44,z],'x','steel')),box('left-tie',[.055,.05,.58],[-.55,.40,0],'metal'),box('right-tie',[.055,.05,.58],[.55,.40,0],'metal')];
for(const shifted of [false,true]){const x=shifted?.29:-.29,pre=shifted?'right':'left',when={shifted};transfer.push(box(pre+'-seat',[.50,.055,.56],[x,.495,0],'sage'),...[-.20,.20].map((dx,n)=>box(pre+'-back-post-'+n,[.035,.38,.035],[x+dx,.685,-.25],'metal',when)),box(pre+'-back',[.48,.22,.035],[x,.77,-.25],'sage',when));transfer[transfer.length-4].visibleWhen=when;for(const z of [-.24,.24])transfer.push(pipe(pre+'-sleeve-'+z,.035,.16,[x,.44,z],'x','dark',when));}
add('transfer','Rail-guided sliding bathing transfer bench',transfer,[],'shifted','Slide seat left / right','Seat, back and sleeves travel together .58 m across fixed rails. Not the fixed draining seat or wheeled wheelchair. No occupant, latch certification, continuous travel, body transfer or load calculation.');range('transfer','shifted',[1,0,0],[-.29,.29],'m',['left-seat','right-seat']);
const platform=[box('base',[1.8,.08,.72],[0,.04,0],'dark'),...[-.65,.65].map((x,n)=>box('column-'+n,[.12,.45,.30],[x,.305,0],'sage'))];
for(const high of [false,true]){const y=high?.92:.67,pre=high?'high':'low',when={high};platform.push(box(pre+'-deck',[1.9,.08,.80],[0,y,0],'cream',when));for(const x of [-.65,.65])platform.push(box(pre+'-ram-'+x,[.08,y-.48,.18],[x,(y+.40)/2,0],'steel',when));for(const x of [-.88,.88])platform.push(box(pre+'-rail-post-'+x,[.035,.22,.035],[x,y+.15,-.36],'metal',when));platform.push(pipe(pre+'-rail',.025,1.80,[0,y+.25,-.36],'x','sage',when));}
add('platform','Adult-height adjustable changing platform',platform,[{...surface('deck',.71,1.72,.62),availableWhen:{high:false}},{...surface('deck',.96,1.72,.62),availableWhen:{high:true}}],'high','Raise / lower changing deck','Adult-length horizontal deck, retained telescoping supports and rear rail move together .25 m. Independent placement supports follow both heights. Not an infant cabinet or reclining treatment couch. No occupant, clinical use, restraint, motor or load certification.');range('platform','high',[0,1,0],[.67,.92],'m',['low-deck','high-deck']);
const basin=[box('rear-foot',[1.08,.06,.22],[0,.03,-.23],'dark'),...[-.48,.48].map((x,n)=>box('tower-'+n,[.10,.70,.18],[x,.41,-.23],'sage')), ...[-.48,.48].map((x,n)=>box('floor-runner-'+n,[.10,.06,.70],[x,.03,0],'dark'))];
for(const high of [false,true]){const y=high?.97:.77,pre=high?'high':'low',when={high};for(const x of [-.48,.48])basin.push(box(pre+'-lift-'+x,[.06,y-.60,.12],[x,(y+.60)/2,-.23],'steel',when));
 basin.push(box(pre+'-bowl-floor',[.56,.035,.40],[.18,y-.17,.02],'cream',when),box(pre+'-left-pad',[.31,.045,.66],[-.375,y,0],'cream',when),box(pre+'-right-rim',[.065,.18,.50],[.4925,y-.0675,.02],'cream',when),box(pre+'-inner-rim',[.04,.18,.50],[-.12,y-.0675,.02],'cream',when),box(pre+'-front-rim',[.58,.18,.045],[.18,y-.0675,.2475],'cream',when),box(pre+'-back-rim',[.58,.18,.045],[.18,y-.0675,-.2075],'cream',when),pipe(pre+'-tap-riser',.025,.18,[.18,y+.04,-.22],'y','metal',when),pipe(pre+'-tap-spout',.025,.19,[.18,y+.13,-.125],'z','metal',when));
 for(const flowing of [false,true]){basin.push({...box(pre+(flowing?'-handle-on':'-handle-off'),[.10,.025,.025],[.18,y+.16,-.22],'dark',{high,flowing}),rotation:[0,flowing?Math.PI/2:0,0]});if(flowing)basin.push(pipe(pre+'-stream',.009,.2575,[.18,y-.02375,-.03],'y','water',{high,flowing}));}
}
add('basin','Knee-clearance adjustable washbasin',basin,[{...offsetSurface('side-pad',.7925,.26,.56,-.375,0),availableWhen:{high:false}},{...offsetSurface('side-pad',.9925,.26,.56,-.375,0),availableWhen:{high:true}}],null,null,'Open front under the bowl, two rear lift towers and a moving bowl/tap with independent valve depiction. Side pad remains level at both heights. No plumbing, water temperature, accessibility standard, knee-clearance certification or human collision model.');configs.basin={state:{high:false,flowing:false},actions:[toggle('toggle','high','Raise / lower basin'),toggle('flow','flowing','Open / close tap')]};range('basin','high',[0,1,0],[.77,.97],'m',['low-left-pad','high-left-pad']);
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='bathing-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'bathing-2026-12-05',measurement:{status:'estimated',note:'Original fictional bathing-room equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/bathing-2026-12-05.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/bathing.html'};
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

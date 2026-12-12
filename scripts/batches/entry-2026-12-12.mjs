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
const rooms={grate:['lobby','laundry'],locker:['lobby','laundry'],bootjack:['lobby','laundry']};
const grate=[box('base',[1.2,.025,.8],[0,.0125,0],'dark'),...[-.57,.57].map((x,n)=>box('side-'+n,[.06,.125,.80],[x,.0875,0],'metal')),box('rear-rail',[1.08,.125,.06],[0,.0875,-.37],'metal'),box('front-rail',[1.08,.025,.06],[0,.1375,.37],'metal')];
for(const open of [false,true]){const pre=open?'raised':'lowered',when={open},root={...box(pre+'-hinge',[1.10,.025,.025],[0,.15,-.37],'metal',when),rotation:[open?-1.15:0,0,0],rotationAxis:[1,0,0]};grate.push(root);for(let n=0;n<13;n++)grate.push({...box(pre+'-slat-'+n,[.045,.025,.72],[(n-6)*.08,0,.36],'sage',when),parent:root.id});grate.push({...box(pre+'-end',[1.08,.025,.03],[0,0,.705],'metal',when),parent:root.id});}
for(const out of [false,true]){const pre=out?'extended':'inserted',z=out?.55:0,when={out};grate.push(box(pre+'-tray',[1.05,.025,.67],[0,.05,z],'cream',when),...[-.51,.51].map((x,n)=>box(pre+'-tray-wall-'+n,[.025,.06,.67],[x,.0925,z],'cream',when)),box(pre+'-tray-end',[1.05,.06,.025],[0,.0925,z+.3225],'cream',when),box(pre+'-handle',[.32,.025,.05],[0,.09,z+.36],'dark',when),...[-.54,.54].map((x,n)=>box(pre+'-retaining-slide-'+n,[.035,.035,.80],[x,.05,z*.5],'metal',when)));for(let n=0;n<7;n++)grate.push(box(pre+'-debris-'+n,[.025,.015,.028],[(n-3)*.12,.07,z+(n%2?.12:-.12)],'wood',when));}
add('grate','Lift-up entry grate with sediment receiver',grate,[],null,null,'Static dirt-trapping slots above an illustrated sediment pan. Raise retained grate before sliding the pan .55 m for maintenance; insert pan before lowering. No active cleaning, tracked dirt, slip rating or certified walking/load surface.');configs.grate={state:{open:false,out:false},actions:[{...toggle('toggle','open','Lift / lower cleaning grate'),requires:{out:false},blockedMessage:'Insert receiver before lowering grate.'},{...toggle('tray','out','Slide / return sediment receiver'),requires:{open:true},blockedMessage:'Lift grate before accessing receiver.'}],stateRules:[{when:{out:true},must:{open:true},message:'Extended receiver requires lifted grate.'}]};range('grate','open',[1,0,0],[0,-1.15],'rad',['lowered-hinge','raised-hinge']);
const locker=[box('plinth',[.90,.12,.60],[0,.06,0],'dark'),...[-.425,.425].map((x,n)=>box('side-'+n,[.05,1.68,.60],[x,.96,0],'sage')),box('back',[.80,1.68,.035],[0,.96,-.2825],'sage'),box('top',[.90,.10,.60],[0,1.85,0],'cream'),box('pan-floor',[.78,.025,.52],[0,.1325,0],'metal'),...[-.245,.245].map((z,n)=>box('pan-rim-'+n,[.78,.06,.025],[0,.175,z],'metal')),pipe('hanging-rail',.018,.80,[0,1.52,0],'x','metal'),box('fan-panel',[.80,.30,.035],[0,1.64,.2825],'cream'),pipe('fan-hub',.06,.06,[0,1.68,.325],'z','dark')];
for(let n=0;n<2;n++){const x=n? .20:-.20;locker.push(box('hook-'+n,[.02,.14,.02],[x,1.45,0],'metal'),box('hanger-'+n,[.26,.025,.025],[x,1.38,0],'wood'),box('rainwear-'+n,[.26,.65,.035],[x,1.0425,0],n?'cream':'wood'));}
for(const closed of [false,true]){const pre=closed?'closed':'open',when={closed},root={...box(pre+'-hinge',[.025,1.32,.025],[-.40,.82,.30],'metal',when),rotation:[0,closed?0:-Math.PI/2,0]};locker.push(root,{...box(pre+'-door',[.80,1.32,.035],[.40,0,0],'sage',when),parent:root.id},{...box(pre+'-handle',[.025,.24,.05],[.71,0,.035],'dark',when),parent:root.id});}
for(const running of [false,true]){const pre=running?'indexed':'idle',when={running};locker.push({...box(pre+'-fan',[.32,.035,.025],[0,1.68,.355],'metal',when),rotation:[0,0,running?.7:0],rotationAxis:[0,0,1]},box(pre+'-indicator',[running?.12:.04,.025,.015],[.25,1.64,.305],running?'paper':'dark',when));}
add('locker','Ventilated wet-garment drying cabinet',locker,[],null,null,'Full-length hanging space and lower drip pan separate wet outerwear from clean clothing. Close retained door before indexing the visible ventilation rotor; stop before opening. No humidity or moisture removal, heat, elapsed drying, sanitation or electrical-safety certification.');configs.locker={state:{closed:false,running:false},actions:[{...toggle('toggle','closed','Close / open drying door'),requires:{running:false},blockedMessage:'Stop ventilation depiction before opening.'},{...toggle('fan','running','Index / stop ventilation depiction'),requires:{closed:true},blockedMessage:'Close door before ventilation depiction.'}],stateRules:[{when:{running:true},must:{closed:true},message:'Ventilation endpoint requires closed door.'}]};range('locker','closed',[0,1,0],[-Math.PI/2,0],'rad',['open-hinge','closed-hinge']);
const bootjack=[box('footplate',[.60,.04,.64],[0,.02,0],'dark'),box('brace-tread',[.36,.025,.26],[0,.0525,.17],'wood'),...[-.26,.26].map((x,n)=>pipe('upright-'+n,.022,1.0,[x,.54,-.23],'sage')),pipe('handrail',.025,.52,[0,1.04,-.23],'x','sage'),box('fork-support',[.42,.15,.09],[0,.115,-.19],'sage'),box('slide-bar',[.40,.025,.09],[0,.2025,-.19],'metal')];
for(const wide of [false,true]){const pre=wide?'wide':'narrow',when={wide},x=wide?.10:.08;for(const side of [-1,1])bootjack.push(box(pre+'-fork-'+side,[.08,.025,.22],[side*x,.2275,-.12],'wood',when),box(pre+'-heel-pad-'+side,[.012,.018,.16],[side*(x-.034),.249,-.09],'dark',when));bootjack.push(box(pre+'-width-knob',[.035,.035,.035],[x,.2325,-.25],'dark',when));}
add('bootjack','Handrail boot-removal station with adjustable heel fork',bootjack,[],'wide','Widen / narrow heel fork','Two retained fork arms translate symmetrically to change heel gap from .08 to .12 m. Front tread braces the opposite foot, rear rail offers a handhold. No avatar/boot extraction, biomechanical fit, fall prevention or certified load/stability.');range('bootjack','wide',[1,0,0],[.08,.10],'m',['narrow-fork-1','wide-fork-1']);
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='entry-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'entry-2026-12-12',measurement:{status:'estimated',note:'Original fictional entry-room equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/entry-2026-12-12.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/entry.html'};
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

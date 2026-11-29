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
// Fixed crib rails and platform; no drop-side state or simulated occupant.
const crib=[...feet(1.40,.76,.25),box('deck',[1.40,.035,.76],[0,.2675,0],'wood'),box('mattress',[1.30,.07,.66],[0,.32,0],'paper')];
for(const z of [-.36,.36]){crib.push(box('top-rail-'+z,[1.40,.045,.04],[0,1.0,z],'wood'));for(let n=0;n<19;n++)crib.push(box('slat-'+z+'-'+n,[.025,.73,.025],[-.66+n*.073333333,.635,z],'cream'));}
for(const x of [-.68,.68])crib.push(box('end-'+x,[.04,.76,.76],[x,.65,0],'wood'));
add('crib','Fixed-rail nursery crib',crib,[],null,null,'Fixed rails, platform and retained mattress; intentionally static. No drop-side, occupant, bedding simulation, load rating or child-safety compliance. Fictional illustration, not a construction or care guide.');
const change=[...feet(1.1,.70,.92),box('top',[1.1,.035,.70],[0,.9375,0],'wood'),box('mat',[.60,.035,.58],[-.20,.9725,0],'sage'),box('back-guard',[1.1,.12,.025],[0,1.0,-.3375],'wood'),...[-.5375,.5375].map((x,n)=>box('end-guard-'+n,[.025,.12,.70],[x,1,0],'wood')),box('lower-shelf',[1.02,.035,.62],[0,.25,0],'wood'),box('drawer-rail-left',[.025,.025,.65],[-.47,.70,0],'metal'),box('drawer-rail-right',[.025,.025,.65],[.47,.70,0],'metal')];
for(const open of [false,true]){const pre=open?'out':'in',w={open},z=open?.36:0;change.push(box(pre+'-drawer-floor',[.96,.025,.60],[0,.715,z],'cream',w),box(pre+'-drawer-front',[1.0,.18,.025],[0,.79,z+.30],'wood',w),...[-.4675,.4675].map((x,n)=>box(pre+'-drawer-side-'+n,[.025,.15,.60],[x,.79,z],'cream',w)),box(pre+'-drawer-back',[.96,.15,.025],[0,.79,z-.2875],'cream',w),box(pre+'-handle',[.20,.025,.04],[0,.79,z+.33],'dark',w));}
add('changing-station','Guarded-top changing station',change,[offsetSurface('supply-top',.955,.28,.56,.36,0),surface('basket-shelf',.2675,.94,.54)],'open','Pull / close supply drawer','Complete supply drawer slides .36 m; mat and top guards remain. Side supply patch and lower basket shelf support props only. No infant, restraints, fall prevention, human-support validation or safety certification.');range('changing-station','open',[0,0,1],[0,.36],'m',['in-drawer-floor','out-drawer-floor']);
const high=[...feet(.58,.64,.60),box('under-seat',[.54,.04,.58],[0,.58,0],'wood'),...[-.24,.24].map((x,n)=>box('arm-upright-'+n,[.03,.22,.03],[x,.71,-.07],'wood')),box('seat',[.42,.045,.40],[0,.6225,0],'wood'),box('back',[.42,.38,.035],[0,.825,-.1825],'sage'),box('footrest',[.44,.03,.17],[0,.34,.20],'wood'),...[-.23,.23].map((x,n)=>box('foot-brace-'+n,[.025,.29,.025],[x,.47,.20],'wood')),box('crotch-post',[.035,.18,.035],[0,.73,.17],'wood'),...[-.24,.24].map((x,n)=>box('tray-runner-'+n,[.025,.035,.62],[x,.80,.22],'metal'))];
for(const extended of [false,true]){const pre=extended?'out':'in',w={extended},z=extended?.43:.20;high.push(box(pre+'-tray',[.56,.025,.32],[0,.83,z],'cream',w),box(pre+'-rim',[.56,.035,.015],[0,.86,z+.1525],'wood',w));}
add('high-chair','Slide-tray feeding chair',high,[{...offsetSurface('tray',.8425,.46,.22,0,.20),availableWhen:{extended:false}}],'extended','Slide / return tray','Retained feeding tray slides .23 m along runners; the service surface is unavailable while extended, so attached props block extension. Fixed seat, back and footrest. No occupant, restraint system, eating simulation or safety certification.');range('high-chair','extended',[0,0,1],[.20,.43],'m',['in-tray','out-tray']);
const stroller=[];
for(const x of [-.28,.28])for(const z of [-.36,.36])stroller.push(pipe('wheel-'+x+z,.10,.045,[x,.10,z],'x','dark'));
for(const z of [-.36,.36])stroller.push(pipe('axle-'+z,.018,.58,[0,.10,z],'x','metal'));
for(const x of [-.25,.25]){stroller.push(tube('frame-a-'+x,[x,.10,.36],[x,.72,-.32],.022,'metal'),tube('frame-b-'+x,[x,.10,-.36],[x,.56,.30],.022,'metal'),tube('handle-upright-'+x,[x,.55,-.20],[x,1.06,-.46],.022,'metal'));}
stroller.push(pipe('handle',.023,.54,[0,1.06,-.46],'x','dark'),box('seat',[.48,.05,.48],[0,.55,.02],'sage'),box('footplate',[.40,.03,.18],[0,.35,.34],'dark'),tube('foot-link',[0,.53,.23],[0,.35,.34],.022,'metal'));
for(const reclined of [false,true])stroller.push({...box(reclined?'back-low':'back-up',[.48,.43,.045],[0,.78,-.20],'sage',{reclined}),pivot:[0,-.215,0],rotation:[reclined?-.45:0,0,0],rotationAxis:[1,0,0]});
for(const braked of [false,true])stroller.push({...box(braked?'brake-down':'brake-up',[.34,.025,.08],[0,.15,-.36],'red',{braked}),pivot:[0,0,.035],rotation:[braked?.35:0,0,0],rotationAxis:[1,0,0]});
stroller.push(box('brake-link',[.035,.055,.035],[0,.1275,-.36],'metal'));
add('stroller','Four-wheel reclining stroller',stroller,[],null,null,'Retained backrest reclines .45 rad; separate rear brake pedal locks placement controls. No occupant, harness, rolling physics, folding or certified brake/safety behavior.');configs.stroller={state:{braked:false,reclined:false},actions:[toggle('toggle','braked','Engage / release parking brake'),toggle('recline','reclined','Recline / return backrest')],placementLockWhen:{braked:true}};range('stroller','reclined',[1,0,0],[0,-.45],'rad',['back-up','back-low']);
const pen=[box('base',[1.4,.025,1.4],[0,.0125,0],'sage')];
for(const x of [-.68,.68])for(const z of [-.68,.68])pen.push(box('post-'+x+z,[.04,.74,.04],[x,.395,z],'wood'));
for(const z of [-.68,.68]){pen.push(box('rail-'+z,[1.4,.035,.035],[0,.75,z],'wood'));if(z<0)for(let n=0;n<17;n++)pen.push(box('rear-slat-'+n,[.025,.72,.025],[-.64+n*.08,.39,z],'cream'));}
for(const x of [-.68,.68]){pen.push(box('rail-x-'+x,[.035,.035,1.4],[x,.75,0],'wood'));for(let n=0;n<17;n++)pen.push(box('side-slat-'+x+'-'+n,[.025,.72,.025],[x,.39,-.64+n*.08],'cream'));}
for(const open of [false,true]){const pre=open?'open':'closed',w={open};pen.push({...box(pre+'-gate',[1.30,.035,.035],[0,.06,.68],'wood',w),pivot:[-.65,0,0],rotation:[0,open?-Math.PI/2:0,0],rotationAxis:[0,1,0]},{...box(pre+'-gate-top',[1.30,.035,.035],[0,.66,0],'wood',w),parent:pre+'-gate'});for(let n=0;n<17;n++)pen.push({...box(pre+'-gate-slat-'+n,[.025,.66,.025],[-.64+n*.08,.33,0],'cream',w),parent:pre+'-gate'});}
pen.push(pipe('hinge',.022,.70,[-.65,.39,.68],'y','metal'));
for(const locked of [false,true])pen.push(box(locked?'bolt-in':'bolt-out',[.15,.025,.03],[locked?.62:.73,.72,.71],'metal',{locked}));
add('play-enclosure','Gated indoor play enclosure',pen,[],null,null,'Full front gate hinges 90 degrees. Slide bolt before opening; gate must close before locking. Fixed floor and rails; no child, containment, climbing, impact or safety certification.');configs['play-enclosure']={state:{open:false,locked:false},actions:[{...toggle('toggle','open','Open / close play gate'),requires:{locked:false},blockedMessage:'Withdraw latch before opening.'},{...toggle('lock','locked','Engage / withdraw gate latch'),requires:{open:false},blockedMessage:'Close gate before locking.'}],stateRules:[{when:{open:true},must:{locked:false},message:'Open gate cannot be latched.'}]};range('play-enclosure','open',[0,1,0],[0,-Math.PI/2],'rad',['closed-gate','open-gate']);
const glider=[box('base',[.72,.045,.78],[0,.0225,0],'wood'),...[-.26,.26].map((x,n)=>box('rail-'+n,[.04,.12,.66],[x,.105,0],'metal'))];
for(const forward of [false,true]){const pre=forward?'forward':'back',w={forward},z=forward?.10:0,root=pre+'-seat';glider.push(box(pre+'-carriage',[.60,.22,.48],[0,.25,z],'wood',w),box(root,[.65,.12,.56],[0,.42,z],'sage',w),{...box(pre+'-back',[.65,.52,.12],[0,.26,-.24],'sage',w),parent:root});for(const x of [-.34,.34])glider.push({...box(pre+'-arm-'+x,[.08,.06,.56],[x,.20,0],'wood',w),parent:root},{...box(pre+'-arm-post-'+x,[.035,.20,.035],[x,.09,.15],'wood',w),parent:root},{...box(pre+'-arm-brace-'+x,[.12,.035,.035],[x*.9,0,.15],'wood',w),parent:root});}
add('nursing-glider','Sliding nursing glider chair',glider,[],'forward','Glide forward / return','Complete seat, back and arms translate .10 m on retained base rails. Discrete illustrative glide, no momentum, caregiver/child, recline, load rating or safety certification.');range('nursing-glider','forward',[0,0,1],[0,.10],'m',['back-seat','forward-seat']);
const warmer=[box('base',[.24,.035,.24],[0,.0175,0],'dark'),cyl('chamber',.10,.18,[0,.125,0],'cream'),cyl('bottle',.035,.20,[0,.195,0],'paper'),cyl('bottle-cap',.037,.025,[0,.3075,0],'sage'),box('control',[.10,.06,.025],[0,.08,.10],'sage')];
for(const closed of [false,true])warmer.push({...box(closed?'cover-down':'cover-up',[.22,.025,.22],[0,.34,0],'cream',{closed}),pivot:[0,0,-.11],rotation:[closed?0:-1.3,0,0],rotationAxis:[1,0,0]});
warmer.push(box('hinge-mast',[.025,.33,.025],[0,.18,-.11],'metal'));
for(const heating of [false,true])warmer.push(box(heating?'indicator-on':'indicator-off',[.025,.025,.008],[0,.08,.116],heating?'red':'dark',{heating}));
add('bottle-warmer','Covered bottle warming station',warmer,[],null,null,'Retained bottle and hinged cover; close before warming indication and stop before opening. No real heat, time, liquid, temperature control, sterilization, nutrition or feeding-safety claim.');configs['bottle-warmer']={state:{closed:false,heating:false},actions:[{...toggle('toggle','closed','Close / open warmer cover'),requires:{heating:false},blockedMessage:'Stop warming indication before opening.'},{...toggle('warm','heating','Warming indication on / off'),requires:{closed:true},blockedMessage:'Close cover before warming indication.'}],stateRules:[{when:{heating:true},must:{closed:true},message:'Warming indication needs closed cover.'}]};range('bottle-warmer','closed',[1,0,0],[-1.3,0],'rad',['cover-up','cover-down']);
const pail=[pipe('lid-hinge',.015,.10,[0,.625,-.15],'x','metal'),cyl('base',.17,.03,[0,.015,0],'dark'),{...cyl('shell',.16,.58,[0,.32,0],'cream'),geometry:{type:'cylinder',radiusBottom:.16,radiusTop:.16,height:.58,segments:24,openTop:true}},box('rear-link',[.025,.59,.025],[0,.325,-.15],'metal')];
for(const pressed of [false,true]){const pre=pressed?'open':'closed',w={pressed};pail.push({...cyl(pre+'-lid',.17,.025,[0,.625,0],'sage',w),pivot:[0,0,-.15],rotation:[pressed?-1.2:0,0,0],rotationAxis:[1,0,0]},{...box(pre+'-pedal',[.14,.025,.11],[0,pressed?.035:.065,.17],'dark',w),rotation:[pressed?0:-.2,0,0],rotationAxis:[1,0,0]},box(pre+'-link',[.025,.025,.31],[0,pressed?.035:.065,0],'metal',w));}
add('diaper-pail','Pedal-lid diaper pail',pail,[],'pressed','Press / release pail pedal','Pedal and linkage lower while the complete retained lid hinges upward. Hollow receptacle, no waste, liner replacement, odor control, spring dynamics or hygiene certification.');range('diaper-pail','pressed',[1,0,0],[0,-1.2],'rad',['closed-lid','open-lid']);
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='family-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'family-2026-11-29',measurement:{status:'estimated',note:'Original fictional family furniture/equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/family-2026-11-29.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/family.html'};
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

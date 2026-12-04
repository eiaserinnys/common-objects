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
const rooms={bench:['greenhouse','workshop'],propagator:['greenhouse'],light:['greenhouse'],irrigator:['greenhouse','workshop'],mixer:['greenhouse','workshop'],plant:['greenhouse','living','office','cafe']};
materials.soil={color:[.30,.24,.18]};materials.leaf={color:[.30,.46,.24]};materials.leafLight={color:[.47,.59,.32]};materials.terra={color:[.66,.40,.28]};
const bench=[...feet(1.4,.70,.88),box('left-worktop',[.54,.04,.70],[-.43,.90,0],'wood'),box('lower-deck',[1.32,.035,.62],[0,.2425,0],'sage'),box('back-rim',[1.4,.08,.035],[0,.94,-.3325],'wood'),box('front-rail',[1.4,.08,.035],[0,.86,.3325],'wood'),box('well-floor',[.80,.035,.58],[.27,.7525,0],'sage')];
for(const x of [-.12,.66])bench.push(box('well-side-'+x,[.025,.13,.58],[x,.835,0],'sage'));for(const z of [-.2775,.2775])bench.push(box('well-end-'+z,[.80,.13,.025],[.27,.835,z],'sage'));
for(const shifted of [false,true]){const pre=shifted?'right':'left',cx=shifted?.38:.18,when={shifted};for(const z of [-.25,.25])bench.push(box(pre+'-sieve-rail-'+z,[.50,.025,.025],[cx,.925,z],'metal',when));for(const x of [-.24,.24])bench.push(box(pre+'-sieve-end-'+x,[.025,.025,.51],[cx+x,.925,0],'metal',when));for(let n=0;n<7;n++)bench.push(box(pre+'-mesh-'+n,[.008,.012,.48],[cx-.21+n*.07,.925,0],'steel',when));}
bench.push(...[-.2625,.2625].map((z,n)=>box('sieve-track-'+n,[.80,.025,.05],[.27,.90,z],'metal')));
add('bench','Potting bench with sliding sieve well',bench,[offsetSurface('work-pad',.92,.48,.60,-.43,0),surface('lower-deck',.26,1.22,.52)],'shifted','Slide sieve right / left','Retained sieve carriage traverses a recessed catch well; separate work pad and lower shelf stay usable. No soil particles, measured sieving or arbitrary tool transport.');range('bench','shifted',[1,0,0],[.18,.38],'m',['left-sieve-rail-0.25','right-sieve-rail-0.25']);
const prop=[...feet(1.10,.72,.45),box('floor',[1.10,.04,.72],[0,.47,0],'wood'),...[-.5375,.5375].map((x,n)=>box('side-'+n,[.025,.28,.72],[x,.63,0],'sage')),...[-.3475,.3475].map((z,n)=>box('end-'+n,[1.05,.28,.025],[0,.63,z],'glass')),pipe('lid-hinge',.02,1.08,[0,.79,-.3475],'x','metal')];
for(const open of [false,true]){const pre=open?'open':'closed',when={open},root={...box(pre+'-back-rim',[1.10,.035,.025],[0,.79,-.3475],'wood',when),rotation:[open?-.90:0,0,0],rotationAxis:[1,0,0]};prop.push(root);for(const p of [box(pre+'-front-rim',[1.10,.035,.025],[0,0,.695],'wood',when),...[-.5375,.5375].map((x,n)=>box(pre+'-side-rim-'+n,[.025,.035,.695],[x,0,.3475],'wood',when)),box(pre+'-panel',[1.05,.012,.67],[0,0,.3475],'glass',when),box(pre+'-handle',[.18,.025,.04],[0,.03,.67],'dark',when)])prop.push({...p,parent:root.id});}
add('propagator','Hinged propagation bench',prop,[surface('seed-bed',.49,.96,.58)],'open','Open / close propagation cover','Retained cover pivots about rear hinge to expose the seed bed. Opaque glazing is deliberate SVG material, not transparency. No heating, humidity, vent automation or germination simulation.');range('propagator','open',[1,0,0],[0,-.90],'rad',['closed-back-rim','open-back-rim']);
const light=[box('base',[1.2,.08,.65],[0,.04,0],'dark'),...[-.55,.55].map((x,n)=>box('upright-'+n,[.045,1.55,.045],[x,.855,0],'sage')),box('top-tie',[1.15,.045,.045],[0,1.63,0],'sage')];
for(const high of [false,true]){const pre=high?'high':'low',y=high?1.40:1.0,when={high};light.push(box(pre+'-fixture',[1.12,.06,.22],[0,y,0],'metal',when),...[-.55,.55].map((x,n)=>box(pre+'-sleeve-'+n,[.075,.12,.075],[x,y,0],'wood',when)));for(const on of [false,true])light.push(box(pre+(on?'-lit':'-unlit'),[1.02,.012,.17],[0,y-.036,0],on?'paper':'dark',{high,on}));}
add('light','Height-adjustable grow-light gantry',light,[surface('base-deck',.08,1.02,.47)],null,null,'Fixture and its sleeves move .40 m on retained uprights; independent light face indication. No illumination, power wiring, spectral output, plant growth or exposure timing.');configs.light={state:{high:false,on:false},actions:[toggle('toggle','high','Raise / lower grow fixture'),toggle('power','on','Grow light on / off')]};range('light','high',[0,1,0],[1.0,1.4],'m',['low-fixture','high-fixture']);
const irrig=[box('base',[.76,.06,.56],[0,.03,0],'dark'),cyl('reservoir',.21,.66,[-.13,.39,0],'sage'),cyl('reservoir-neck',.14,.055,[-.13,.7475,0],'cream'),cyl('cap',.15,.025,[-.13,.7875,0],'wood'),box('pump',[.18,.18,.20],[.25,.15,0],'metal'),tube('intake',[-.13,.10,.14],[.25,.15,.10],.02,'steel'),pipe('riser',.022,.58,[.25,.48,.05],'y','steel'),pipe('spout',.022,.20,[.25,.77,.13],'z','steel'),box('receiver',[.17,.035,.14],[.25,.0775,.20],'cream')];
for(const primed of [false,true])irrig.push(box(primed?'gauge-full':'gauge-empty',[.045,primed?.28:.06,.018],[-.13,primed?.39:.28,.214],'glass',{primed}));
for(const flowing of [false,true]){irrig.push({...box(flowing?'valve-open':'valve-closed',[.13,.025,.025],[.25,.79,.05],'wood',{flowing}),rotation:[0,flowing?Math.PI/2:0,0]});if(flowing)irrig.push(cyl('stream',.009,.653,[.25,.4215,.23],'glass',{flowing:true}));}
add('irrigator','Reservoir and drip preparation station',irrig,[],null,null,'Prime indication then valve opening shows a stream into its retained receiver. Close delivery before resetting prime. Small prepared-water station, not the existing building booster skid. No real fluid, pump pressure, dosing, moisture sensing or cross-asset irrigation.');configs.irrigator={state:{primed:false,flowing:false},actions:[{...toggle('toggle','primed','Prime / reset reservoir indication'),requires:{flowing:false},blockedMessage:'Close delivery before resetting prime.'},{...toggle('flow','flowing','Open / close delivery valve'),requires:{primed:true},blockedMessage:'Prime station before delivery.'}],stateRules:[{when:{flowing:true},must:{primed:true},message:'Delivery requires prime.'}]};range('irrigator','flowing',[0,1,0],[0,Math.PI/2],'rad',['valve-closed','valve-open']);
const mixer=[...feet(.76,.58,.62),box('base-brace',[.70,.045,.50],[0,.18,0],'sage'),...[-.34,.34].map((x,n)=>box('bearing-post-'+n,[.05,.22,.06],[x,.65,0],'sage')),pipe('axle',.035,.80,[0,.73,0],'x','metal')];
for(const stepped of [false,true]){const pre=stepped?'turned':'rest',when={stepped},root={...pipe(pre+'-drum',.24,.58,[0,.73,0],'x','wood',when),rotation:[stepped?Math.PI/2:0,0,Math.PI/2]};
// Barrel and visible longitudinal ribs revolve around the horizontal X axis.
root.rotation=[0,0,Math.PI/2];root.geometry.openTop=true;mixer.push(root);for(let n=0;n<8;n++){const t=n*Math.PI/4+(stepped?Math.PI/8:0);mixer.push(box(pre+'-rib-'+n,[.58,.025,.025],[0,.73+.24*Math.sin(t),.24*Math.cos(t)],n===0?'cream':'metal',when));}mixer.push({...box(pre+'-crank',[.025,.18,.025],[.39,.73,0],'dark',when),rotation:[stepped?Math.PI/8:0,0,0],rotationAxis:[1,0,0]},pipe(pre+'-grip',.025,.10,[.44,.73+.09*Math.cos(stepped?Math.PI/8:0),.09*Math.sin(stepped?Math.PI/8:0)],'x','wood',when));}
for(const closed of [false,true]){const pre=closed?'closed':'open',door={...pipe(pre+'-end',.23,.025,[-.305,.73,0],'x','sage',{closed}),rotation:[0,0,Math.PI/2]};if(!closed){door.position=[-.55,.73,.24];door.rotation=[Math.PI/2,0,0];}mixer.push(door);}
mixer.push(box('door-link',[.20,.035,.055],[-.38,.73,.24],'metal'));
mixer.push(...[-.34,.34].map((x,n)=>box('bearing-crossfoot-'+n,[.07,.05,.54],[x,.60,0],'sage')));
add('mixer','Hand-cranked potting-media drum',mixer,[],null,null,'Close retained end hatch before indexing barrel ribs and crank; return indexed pose before opening hatch. Opaque barrel does not show internal media. No real blending, particulate flow, torque or continuous cycle.');configs.mixer={state:{closed:false,stepped:false},actions:[{...toggle('toggle','closed','Close / open drum hatch'),requires:{stepped:false},blockedMessage:'Return drum endpoint before opening hatch.'},{...toggle('crank','stepped','Index / return mixing drum'),requires:{closed:true},blockedMessage:'Close hatch before cranking.'}],stateRules:[{when:{stepped:true},must:{closed:true},message:'Indexed drum requires closed hatch.'}]};range('mixer','stepped',[1,0,0],[0,Math.PI/8],'rad',['rest-crank','turned-crank']);
const plant=[cyl('pot',.20,.35,[0,.175,0],'terra',undefined,.25),cyl('rim',.265,.04,[0,.35,0],'terra'),cyl('soil',.242,.012,[0,.377,0],'soil'),cyl('trunk',.028,1.12,[0,.93,0],'wood')];
for(let n=0;n<9;n++){const a=n*2.4,y=.73+n*.075,r=.20+(n%3)*.045,tip=[Math.cos(a)*r,y+.12,Math.sin(a)*r];plant.push(tube('branch-'+n,[0,y,0],tip,.013,'wood'));for(let k=0;k<3;k++){const angle=a+(k-1)*.65,end=[tip[0]+Math.cos(angle)*.09,tip[1]+.035*k,tip[2]+Math.sin(angle)*.09];plant.push(tube('twig-'+n+'-'+k,tip,end,.005,'wood'),{...cyl('leaf-'+n+'-'+k,.085,.012,end,n%2?'leaf':'leafLight'),rotation:[.20*Math.sin(angle),angle,.32*Math.cos(angle)]});}}
add('plant','Potted broadleaf indoor specimen',plant,[],null,null,'Static original potted plant: trunk, nine branching sprays and leaf plates form one independent source. No species identification, growth, wilting, watering response, wind or detachable leaves.');
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='greenhouse-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'greenhouse-2026-12-04',measurement:{status:'estimated',note:'Original fictional greenhouse-room equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/greenhouse-2026-12-04.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/greenhouse.html'};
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

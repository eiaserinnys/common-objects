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
const rooms={cabinet:['bedroom','lobby'],rail:['bedroom','shop'],carousel:['bedroom','shop'],dryer:['laundry','lobby'],press:['bedroom','laundry'],cubicle:['shop','fitness']};
const cabinet=[...feet(.8,.38,.10),box('back',[.8,1.05,.025],[0,.625,-.1775],'sage'),box('top',[.8,.035,.38],[0,1.1325,0],'wood'),box('bottom',[.8,.03,.38],[0,.115,0],'wood'),...[-.385,.385].map((x,n)=>box('side-'+n,[.03,1.02,.38],[x,.625,0],'sage'))];
for(const [level,key,y] of [['lower','open',.35],['upper','upper',.83]])for(const open of [false,true]){const pre=level+(open?'-out':'-in'),when={[key]:open};const front={...box(pre+'-front',[.73,.40,.025],[0,y,.1775],'wood',when),pivot:[0,-.2,0],rotation:[open?.62:0,0,0],rotationAxis:[1,0,0]};cabinet.push(front);for(const p of [box(pre+'-tray',[.70,.025,.28],[0,-.18,-.14],'cream',when),box(pre+'-lip',[.70,.08,.02],[0,-.135,-.27],'sage',when),box(pre+'-pull',[.18,.025,.05],[0,.12,.0325],'dark',when),...[-.34,.34].map((x,n)=>box(pre+'-cheek-'+n,[.02,.18,.28],[x,-.10,-.14],'cream',when))])cabinet.push({...p,parent:front.id});}
cabinet.push(...[.15,.63].map((y,n)=>pipe('bin-hinge-'+n,.02,.80,[0,y,.1775],'x','metal')));
add('cabinet','Two-bin tilt-out shoe cabinet',cabinet,[surface('top',1.15,.72,.30)],null,null,'Two independently pivoting retained shoe bins expose inclined trays. No shoes counted, soft contents, load or continuous clearance physics.');configs.cabinet={state:{open:false,upper:false},actions:[toggle('toggle','open','Tilt / close lower shoe bin'),toggle('upper','upper','Tilt / close upper shoe bin')]};range('cabinet','open',[1,0,0],[0,.62],'rad',['lower-in-front','lower-out-front']);
const rail=[box('base',[1.12,.06,.7],[0,.03,0],'dark'),...[-.52,.52].map((x,n)=>box('upright-'+n,[.055,1.90,.055],[x,1.0,-.22],'sage')),box('top-brace',[1.1,.055,.055],[0,1.925,-.22],'sage'),box('shoe-deck',[1.02,.04,.52],[0,.18,0],'wood'),...[-.45,.45].map((x,n)=>box('deck-leg-'+n,[.05,.10,.40],[x,.11,0],'sage'))];
for(const low of [false,true]){const pre=low?'lowered':'raised',when={low};const root={...pipe(pre+'-pivot',.035,1.06,[0,1.25,-.22],'x','metal',when),rotation:[low?Math.PI/2:0,0,Math.PI/2]};
// A box root supplies a stable X hinge frame for the rigid rail/arms.
const pivot={...box(pre+'-hub',[1.08,.05,.05],[0,1.25,-.22],'metal',when),rotation:[low?Math.PI/2:0,0,0],rotationAxis:[1,0,0]};rail.push(pivot);for(const p of [...[-.48,.48].map((x,n)=>box(pre+'-arm-'+n,[.035,.55,.035],[x,.275,0],'metal',when)),pipe(pre+'-bar',.022,.99,[0,.55,0],'x','wood',when)])rail.push({...p,parent:pivot.id});const z=low?.33:-.22,y=low?1.25:1.80;rail.push(box(pre+'-pull-stem',[.018,.45,.018],[0,y-.225,z],'dark',when),pipe(pre+'-pull-grip',.02,.18,[0,y-.45,z],'x','dark',when));}
add('rail','Pull-down garment rail frame',rail,[surface('shoe-deck',.20,.90,.44)],'low','Lower / raise garment rail','Retained rigid arms rotate 90 degrees to lower and advance the hanging rail; pull handle remains vertical. No spring, garment suspension, force or load certification.');range('rail','low',[1,0,0],[0,Math.PI/2],'rad',['raised-hub','lowered-hub']);
const carousel=[cyl('base',.38,.06,[0,.03,0],'dark'),cyl('mast',.035,1.70,[0,.91,0],'metal'),cyl('collar',.07,.08,[0,1.72,0],'sage')];
for(const turned of [false,true]){const pre=turned?'turned':'rest',when={turned},root={...box(pre+'-cross',[1.16,.045,.045],[0,1.77,0],'wood',when),rotation:[0,turned?Math.PI/4:0,0]};carousel.push(root,{...box(pre+'-cross-z',[.045,.045,.86],[0,0,0],'wood',when),parent:root.id});for(const [n,x,z] of [[0,-.54,0],[1,.54,0],[2,0,-.39],[3,0,.39]])carousel.push({...box(pre+'-stop-'+n,[.025,.12,.025],[x,-.04,z],'sage',when),parent:root.id});}
add('carousel','Rotating garment access carousel',carousel,[],'turned','Rotate / return hanging cross','Unequal retained radial hanging arms turn together by 45 degrees around the mast. Stops prevent illustrated hanger run-off. No hangers/garments counted, bearing physics or continuous rotation.');range('carousel','turned',[0,1,0],[0,Math.PI/4],'rad',['rest-cross','turned-cross']);
const dryer=[box('base',[.66,.06,.44],[0,.03,0],'dark'),box('housing',[.62,.30,.32],[0,.21,-.04],'sage'),box('manifold',[.60,.07,.09],[0,.41,-.12],'metal')];
for(const x of [-.23,-.075,.075,.23]){dryer.push(cyl('nozzle-'+x,.025,.45,[x,.66,-.12],'steel'),pipe('outlet-'+x,.025,.14,[x,.87,-.06],'z','steel'));}
for(const powered of [false,true])dryer.push(box(powered?'lamp-on':'lamp-off',[.055,.01,.04],[.24,.365,.04],powered?'green':'cream',{powered}));
// Exposed rotor is an operational indicator in front of the air housing.
dryer.push(pipe('rotor-axis',.025,.075,[0,.23,.145],'z','dark'));
for(const stepped of [false,true]){const pre=stepped?'step':'rest',when={stepped},root={...box(pre+'-fan',[.23,.035,.015],[0,.23,.19],'cream',when),rotation:[0,0,stepped?Math.PI/4:0],rotationAxis:[0,0,1]};dryer.push(root,{...box(pre+'-fan-cross',[.035,.23,.015],[0,0,0],'cream',when),parent:root.id});}
dryer.push(box('supply-neck',[.12,.06,.08],[0,.37,-.12],'metal'));
add('dryer','Four-nozzle boot drying station',dryer,[],null,null,'Power indicator and visible fan rotor index feed four inverted boot nozzles. No boots counted, airflow, moisture, temperature or elapsed drying simulation.');configs.dryer={state:{powered:false,stepped:false},actions:[{...toggle('toggle','powered','Dryer power on / off'),requires:{stepped:false},blockedMessage:'Return rotor endpoint before power-off.'},{...toggle('step','stepped','Index / return fan rotor'),requires:{powered:true},blockedMessage:'Power dryer before stepping rotor.'}],stateRules:[{when:{stepped:true},must:{powered:true},message:'Rotor endpoint requires power.'}]};range('dryer','stepped',[0,0,1],[0,Math.PI/4],'rad',['rest-fan','step-fan']);
const press=[box('base',[.58,.05,.48],[0,.025,0],'dark'),box('back-leg',[.06,.22,.06],[0,.16,-.12],'metal'),box('back-plate',[.44,.86,.06],[0,.65,-.12],'sage'),box('top-control',[.44,.06,.10],[0,1.11,-.10],'sage')];
for(const closed of [false,true]){const pre=closed?'closed':'open',when={closed},front={...box(pre+'-plate',[.44,.84,.04],[0,.65,-.065],'wood',when),pivot:[0,-.42,0],rotation:[closed?0:.45,0,0],rotationAxis:[1,0,0]};press.push(front,{...box(pre+'-handle',[.22,.03,.06],[0,.36,.045],'dark',when),parent:front.id});}
for(const heating of [false,true])press.push(box(heating?'heat-on':'heat-off',[.08,.02,.04],[.13,1.15,-.08],heating?'red':'cream',{heating}));
press.push(pipe('plate-hinge',.03,.50,[0,.23,-.065],'x','metal'));
add('press','Vertical trouser pressing stand',press,[],null,null,'Vertical retained clamping plate closes before heat indication; cooling/reset required before opening. Distinct upright crease clamping from the existing flat steam press. No actual heat, steam, fabric deformation or timer.');configs.press={state:{closed:false,heating:false},actions:[{...toggle('toggle','closed','Close / open pressing plate'),requires:{heating:false},blockedMessage:'Switch heat off before opening plate.'},{...toggle('heat','heating','Heat indication on / off'),requires:{closed:true},blockedMessage:'Close pressing plate before heat.'}],stateRules:[{when:{heating:true},must:{closed:true},message:'Heat requires closed plate.'}]};range('press','closed',[1,0,0],[.45,0],'rad',['open-plate','closed-plate']);
const cubicle=[box('rear',[1.4,2.1,.04],[0,1.05,-.63],'sage'),...[-.68,.68].map((x,n)=>box('side-'+n,[.04,2.1,1.3],[x,1.05,0],'cream')),box('track',[1.4,.06,.09],[0,2.07,.605],'dark')];
for(const open of [false,true])for(const side of [-1,1]){const pre=(open?'open':'closed')+'-'+side;const x=side*(open?.54:.32),width=open?.26:.64;for(let n=0;n<4;n++)cubicle.push(box(pre+'-fold-'+n,[width/4+.003,1.82,.035],[x+(n-1.5)*width/4,1.11,.605+(n%2)*.025],'wood',{open}));cubicle.push(box(pre+'-runner',[width,.035,.055],[x,2.035,.605],'metal',{open}));}
add('cubicle','Sliding-screen fitting cubicle',cubicle,[],'open','Slide screens open / closed','Two retained pleated screen banks compress sideways to reveal the entrance. Fixed rear and sides define one standalone fitting fixture, not a whole registered room. No fabric physics, accessibility certification or person occupancy simulation.');range('cubicle','open',[1,0,0],[.32,.54],'m',['closed-1-fold-0','open-1-fold-0']);
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='cloakroom-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'cloakroom-2026-12-03',measurement:{status:'estimated',note:'Original fictional cloakroom-room equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/cloakroom-2026-12-03.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/cloakroom.html'};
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

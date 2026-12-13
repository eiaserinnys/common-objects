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
const rooms={dryer:['kitchen','workshop'],press:['kitchen','workshop'],bath:['kitchen','workshop']};
const dryer=[...feet(.50,.50,.055),box('floor',[.50,.025,.50],[0,.0675,0],'metal'),...[-.23,.23].map((x,n)=>box('side-'+n,[.04,.34,.50],[x,.25,0],'sage')),box('rear',[.42,.34,.04],[0,.25,-.23],'sage'),box('top',[.50,.04,.50],[0,.44,0],'cream'),box('fan-panel',[.42,.08,.03],[0,.38,.235],'cream'),pipe('fan-hub',.025,.04,[0,.38,.265],'z','dark')];
for(let n=0;n<2;n++)dryer.push(box('fixed-tray-'+n,[.42,.012,.42],[0,.12+n*.08,0],'metal'));
for(const out of [false,true]){const pre=out?'extended':'inserted',when={out},z=out?.32:0;dryer.push(box(pre+'-tray',[.42,.012,.42],[0,.28,z],'metal',when),box(pre+'-front',[.44,.045,.025],[0,.295,z+.2225],'sage',when),...[-.21,.21].map((x,n)=>box(pre+'-slide-'+n,[.015,.025,.48],[x,.2675,z*.5],'metal',when)));for(let n=0;n<6;n++)dryer.push(cyl(pre+'-fruit-'+n,.035,.012,[(n%3-1)*.10,.292,z+(n<3?-.10:.10)],'food',when));}
for(const running of [false,true]){const pre=running?'indexed':'idle',when={running};dryer.push({...box(pre+'-rotor',[.12,.015,.015],[0,.38,.285],'metal',when),rotation:[0,0,running?.7:0],rotationAxis:[0,0,1]},box(pre+'-status',[running?.07:.025,.018,.012],[.14,.38,.255],'dark',when));}
add('dryer','Countertop tray food dehydrator',dryer,[],null,null,'Upper food tray extends .32 m on retained slides; return before indexing ventilation rotor. Stop endpoint before extraction. Lower trays remain visible. No actual drying, temperature, elapsed time, sanitation or food preservation.');configs.dryer={state:{out:false,running:false},actions:[{...toggle('toggle','out','Extend / return drying tray'),requires:{running:false},blockedMessage:'Stop ventilation endpoint before tray extraction.'},{...toggle('fan','running','Index / stop ventilation depiction'),requires:{out:false},blockedMessage:'Return tray before ventilation depiction.'}],stateRules:[{when:{running:true},must:{out:false},message:'Ventilation requires inserted tray.'}]};range('dryer','out',[0,0,1],[0,.32],'m',['inserted-tray','extended-tray']);motion.dryer.push({stateKey:'running',axis:[0,0,1],values:[0,.7],units:'rad',parts:['idle-rotor','indexed-rotor'],mode:'discrete-endpoints'});
const press=[...feet(.65,.60,.20),box('base',[.65,.04,.60],[0,.22,0],'sage'),...[-.28,.28].map((x,n)=>box('frame-'+n,[.07,1.0,.07],[x,.74,0],'sage')),box('crosshead',[.65,.08,.10],[0,1.20,0],'wood'),box('pan-riser',[.50,.03,.48],[0,.255,0],'metal'),box('catch-deck',[.52,.025,.50],[0,.27,0],'metal')];
for(const open of [false,true]){const pre=open?'out':'in',when={open},z=open?.35:0;press.push(cyl(pre+'-basket-floor',.21,.025,[0,.305,z],'wood',when),...[-.19,.19].map((x,n)=>box(pre+'-basket-slide-'+n,[.035,.035,.65],[x,.275,z*.5],'metal',when)));for(let n=0;n<12;n++){const a=n*Math.PI/6;press.push({...box(pre+'-basket-stave-'+n,[.07,.31,.025],[.21*Math.sin(a),.4725,z+.21*Math.cos(a)],'wood',when),rotation:[0,a,0]});}}
for(const pressed of [false,true]){const pre=pressed?'down':'up',when={pressed},y=pressed?.40:.76;press.push(cyl(pre+'-platen',.185,.035,[0,y,0],'metal',when),cyl(pre+'-screw',.024,1.32-y,[0,(1.32+y)/2,0],'metal',when),{...box(pre+'-crank',[.42,.035,.04],[0,1.32,0],'dark',when),rotation:[0,pressed?Math.PI/2:0,0]});}
for(const open of [false,true])for(const pressed of [false,true]){if(open&&pressed)continue;const h=pressed?.065:.12;press.push(cyl('pulp-'+open+'-'+pressed,.17,h,[0,.3175+h/2,open?.35:0],'food',{open,pressed}));}
add('press','Manual fruit screw press with sliding basket',press,[],null,null,'Basket slides .35 m for access only with ram raised. Press endpoint lowers platen and compresses internal pulp sample while crank indexes; release before access. No liquid yield, continuous screw thread, force, food handling or safety certification.');configs.press={state:{open:false,pressed:false},actions:[{...toggle('toggle','open','Slide / return fruit basket'),requires:{pressed:false},blockedMessage:'Raise ram before sliding basket.'},{...toggle('press','pressed','Lower / raise screw ram'),requires:{open:false},blockedMessage:'Return basket before pressing.'}],stateRules:[{when:{pressed:true},must:{open:false},message:'Press endpoint requires basket inserted.'}]};range('press','pressed',[0,1,0],[.76,.40],'m',['up-platen','down-platen']);motion.press.push({stateKey:'open',axis:[0,0,1],values:[0,.35],units:'m',parts:['in-basket-floor','out-basket-floor'],mode:'discrete-endpoints'});
const bath=[cyl('base',.24,.045,[0,.0225,0],'dark'),cyl('bottom',.23,.025,[0,.0575,0],'metal'),{...cyl('vessel-wall',.24,.34,[0,.22,0],'sage'),geometry:{type:'cylinder',radiusBottom:.24,radiusTop:.24,height:.34,segments:24,openTop:true,openBottom:true}},...[-.29,.29].map((x,n)=>box('side-handle-'+n,[.12,.035,.08],[x,.30,0],'dark'))];
for(const open of [false,true]){const pre=open?'open':'closed',when={open},root={...box(pre+'-lid-hinge',[.16,.025,.025],[0,.4025,-.23],'metal',when),rotation:[open?-1.35:0,0,0],rotationAxis:[1,0,0]};bath.push(root,{...cyl(pre+'-lid',.245,.025,[0,0,.23],'cream',when),parent:root.id},{...box(pre+'-lid-knob',[.075,.04,.045],[0,.03,.23],'dark',when),parent:root.id});}
for(const raised of [false,true]){const pre=raised?'lifted':'lowered',when={raised},y=raised?.36:.08;bath.push(cyl(pre+'-rack',.195,.015,[0,y,0],'metal',when),...[-.18,.18].map((x,n)=>box(pre+'-rack-handle-'+n,[.02,.28,.02],[x,y+.1475,0],'metal',when)));for(let n=0;n<3;n++){const a=n*2*Math.PI/3;const x=.105*Math.sin(a),z=.105*Math.cos(a);bath.push(cyl(pre+'-jar-'+n,.065,.18,[x,y+.0975,z],'food',when),cyl(pre+'-jar-lid-'+n,.067,.018,[x,y+.1965,z],'cream',when));}}
// Fixed guide columns connect and locate both rack endpoints; these are not a certified lift.
bath.push(...[-.18,.18].map((x,n)=>box('rack-guide-'+n,[.03,.29,.03],[x,.215,0],'metal')));
add('bath','Water-bath vessel with guided jar basket',bath,[],null,null,'Open retained lid before raising internal jar rack .28 m on fixed guides; lower before closing. Three jars remain on basket through both poses. No heat, boiling, pressure, liquid flow, processing times or safe preservation claim.');configs.bath={state:{open:false,raised:false},actions:[{...toggle('toggle','open','Open / close vessel lid'),requires:{raised:false},blockedMessage:'Lower basket before closing lid.'},{...toggle('lift','raised','Lift / lower jar basket'),requires:{open:true},blockedMessage:'Open lid before lifting basket.'}],stateRules:[{when:{raised:true},must:{open:true},message:'Raised basket requires open lid.'}]};range('bath','raised',[0,1,0],[.08,.36],'m',['lowered-rack','lifted-rack']);motion.bath.push({stateKey:'open',axis:[1,0,0],values:[0,-1.35],units:'rad',parts:['closed-lid-hinge','open-lid-hinge'],mode:'discrete-endpoints'});
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='preserve-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'preserve-2026-12-13',measurement:{status:'estimated',note:'Original fictional preserve-room equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/preserve-2026-12-13.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/preserve.html'};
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

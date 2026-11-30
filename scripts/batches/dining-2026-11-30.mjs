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
// Open wells and folding tray shelf belong to one freestanding serving counter.
const hot=[...feet(1.5,.75,.8),...[-.325,.325].map((z,n)=>box('upper-brace-'+n,[1.5,.04,.08],[0,.80,z],'metal')),box('lower-brace',[1.42,.04,.65],[0,.24,0],'metal'),box('front-apron',[1.5,.15,.025],[0,.8,.3625],'sage'),box('rear-apron',[1.5,.15,.025],[0,.8,-.3625],'sage')];
for(const x of [-.7375,.7375])hot.push(box('side-'+x,[.025,.15,.75],[x,.8,0],'steel'));
// Deck strips surround actual recessed pans rather than covering them.
for(const x of [-.70,0,.70])hot.push(box('deck-'+x,[x===0?.14:.10,.035,.75],[x,.8925,0],'steel'));
for(const z of [-.325,.325])hot.push(box('deck-edge-'+z,[1.5,.035,.10],[0,.8925,z],'steel'));
for(const x of [-.35,.35]){hot.push(box('pan-bottom-'+x,[.55,.025,.50],[x,.75,0],'steel'));for(const sx of [-1,1])hot.push(box('pan-side-'+x+sx,[.025,.15,.50],[x+sx*.2625,.825,0],'steel'));for(const z of [-.2375,.2375])hot.push(box('pan-end-'+x+z,[.55,.15,.025],[x,.825,z],'steel'));}
for(const x of [-.35,.35]){for(const side of [-1,1])hot.push(box('pan-flange-x-'+x+side,[.07,.02,.56],[x+side*.275,.89,0],'steel'));for(const z of [-.25,.25])hot.push(box('pan-flange-z-'+x+z,[.60,.02,.07],[x,.89,z],'steel'));}
for(const folded of [false,true]){const pre=folded?'folded':'level';hot.push({...box(pre+'-shelf',[1.5,.03,.34],[0,.89,.545],'wood',{folded}),pivot:[0,0,-.17],rotation:[folded?Math.PI/2:0,0,0],rotationAxis:[1,0,0]});}
hot.push(pipe('shelf-hinge',.018,1.45,[0,.89,.375],'x','metal'),box('control',[.08,.03,.12],[.70,.925,0],'dark'));
for(const heating of [false,true])hot.push(box(heating?'heat-on':'heat-off',[.03,.006,.04],[.70,.943,0],heating?'red':'cream',{heating}));
add('hot-well','Twin-well buffet serving counter',hot,[{...offsetSurface('tray-shelf',.905,1.40,.28,0,.545),availableWhen:{folded:false}}],null,null,'Two hollow service pans; full guest tray shelf folds down 90 degrees. Occupied shelf prevents folding through attachment validation. Separate warming indicator, no food, water, temperature or cooking simulation.');configs['hot-well']={state:{folded:false,heating:false},actions:[toggle('toggle','folded','Fold / level guest tray shelf'),toggle('heat','heating','Warming indication on / off')]};range('hot-well','folded',[1,0,0],[0,Math.PI/2],'rad',['level-shelf','folded-shelf']);
// Plate elevator: retained platform and plate stack move together between guide posts.
const lift=[...wheeledFeet(.46,.46),box('chassis',[.55,.035,.55],[0,.0875,0],'sage'),box('rear-panel',[.55,.72,.025],[0,.465,-.2625],'cream')];
for(const x of [-.24,.24])for(const z of [-.24,.24])lift.push(pipe('guide-'+x+z,.018,.84,[x,.525,z],'metal'));
for(const raised of [false,true]){const pre=raised?'high':'low',y=raised?.80:.60,w={raised};lift.push(cyl(pre+'-platform',.205,.035,[0,y,0],'metal',w),cyl(pre+'-shaft',.04,y-.105,[0,(y+.105)/2,0],'metal',w));for(let n=0;n<7;n++)lift.push(cyl(pre+'-plate-'+n,.19,.012,[0,y+.0235+n*.018,0],'paper',w),cyl(pre+'-plate-foot-'+n,.13,.006,[0,y+.0145+n*.018,0],'paper',w));}
for(const braked of [false,true])lift.push(box(braked?'brake-down':'brake-up',[.18,.02,.08],[0,braked?.035:.065,.27],braked?'red':'dark',{braked}));lift.push(box('brake-bracket',[.025,.055,.08],[0,.0725,.24],'metal'));
add('plate-elevator','Guided plate dispensing elevator',lift,[{...surface('stack-top',.7375,.24,.24),availableWhen:{raised:false}},{...surface('stack-top',.9375,.24,.24),availableWhen:{raised:true}}],null,null,'Platform, shaft and seven retained plates rise .20 m together. Brake before raising; lower before releasing brake. Attached prop follows active stack height. Illustrative assisted lift, not a measured spring, plate inventory or load model.');configs['plate-elevator']={state:{raised:false,braked:false},actions:[{...toggle('toggle','raised','Raise / lower plate platform'),requires:{braked:true},blockedMessage:'Engage transport brake before platform movement.'},{...toggle('brake','braked','Engage / release transport brake'),requires:{raised:false},blockedMessage:'Lower platform before releasing brake.'}],placementLockWhen:{braked:true},stateRules:[{when:{raised:true},must:{braked:true},message:'Raised platform requires brake.'}]};range('plate-elevator','raised',[0,1,0],[.60,.80],'m',['low-platform','high-platform']);
// Batch urn has retained lid and a mechanical tap handle, not simulated fluid.
const urn=[cyl('base',.18,.05,[0,.025,0],'dark'),cyl('tank',.16,.43,[0,.265,0],'steel'),pipe('spout',.025,.16,[0,.15,.20],'z','metal'),pipe('nozzle',.025,.055,[0,.12,.2675],'y','metal'),box('tap-block',[.065,.06,.055],[0,.185,.235],'metal'),box('hinge-support',[.035,.45,.035],[0,.275,-.155],'metal')];
for(const x of [-.18,.18])urn.push(box('handle-'+x,[.05,.12,.06],[x,.36,0],'dark'),box('handle-link-'+x,[.06,.025,.06],[x*.85,.4,0],'metal'));
for(const open of [false,true])urn.push({...cyl(open?'lid-open':'lid-closed',.17,.025,[0,.4975,0],'cream',{open}),pivot:[0,0,-.155],rotation:[open?-1.2:0,0,0],rotationAxis:[1,0,0]});
for(const flowing of [false,true])urn.push({...box(flowing?'tap-open':'tap-closed',[.025,.10,.025],[0,.25,.235],flowing?'sage':'dark',{flowing}),pivot:[0,-.05,0],rotation:[flowing?-.8:0,0,0],rotationAxis:[1,0,0]});
add('beverage-urn','Batch beverage service urn',urn,[],null,null,'Retained lid hinges; tap lever rotates .8 rad. Close tap before opening vessel and close lid before tap service. No fluid, volume, filling, brewing, heater, electrical or food-safety model.');configs['beverage-urn']={state:{open:false,flowing:false},actions:[{...toggle('toggle','open','Open / close urn lid'),requires:{flowing:false},blockedMessage:'Close tap before opening urn.'},{...toggle('tap','flowing','Open / close service tap'),requires:{open:false},blockedMessage:'Close urn lid before tap service.'}],stateRules:[{when:{flowing:true},must:{open:false},message:'Service tap requires closed lid.'}]};range('beverage-urn','flowing',[1,0,0],[0,-.8],'rad',['tap-closed','tap-open']);
const ret=[...feet(1.20,.65,.16),box('base',[1.2,.035,.65],[0,.1775,0],'wood'),box('left',[.035,1.05,.65],[-.5825,.72,0],'sage'),box('right',[.035,1.05,.65],[.5825,.72,0],'sage'),box('divider',[.035,.90,.65],[.12,.645,0],'wood'),box('back',[1.2,1.05,.025],[0,.72,-.3125],'wood'),box('sorting-top',[1.2,.035,.65],[0,1.2625,0],'wood')];
for(let n=0;n<4;n++)ret.push(box('tray-shelf-'+n,[.68,.025,.60],[-.23,.34+n*.19,0],'cream'));
ret.push({...cyl('waste-receiver',.18,.56,[.35,.475,0],'metal'),geometry:{type:'cylinder',radiusBottom:.18,radiusTop:.18,height:.56,segments:16,openTop:true}},box('flap-frame',[.46,.04,.08],[.35,1.16,.285],'wood'));
for(const pushed of [false,true])ret.push({...box(pushed?'flap-in':'flap-front',[.40,.27,.025],[.35,1.005,.30],'cream',{pushed}),pivot:[0,.135,0],rotation:[pushed?.95:0,0,0],rotationAxis:[1,0,0]});
add('tray-return','Sorted tray return station',ret,[offsetSurface('sorting-top',1.28,1.10,.55),offsetSurface('tray-bay',.7325,.60,.52,-.23,0)],'pushed','Push / return waste flap','Pivoting waste flap above visible receiver and four pass-through tray bays. Sorting ledge and one empty tray bay accept props. No automatic cleaning, waste transfer, hygiene claim or contents removal.');range('tray-return','pushed',[1,0,0],[0,.95],'rad',['flap-front','flap-in']);
// Split soup lids allow independent service access without removing either leaf.
const soup=[cyl('foot',.18,.045,[0,.0225,0],'dark'),{...cyl('body',.20,.27,[0,.18,0],'sage'),geometry:{type:'cylinder',radiusBottom:.20,radiusTop:.20,height:.27,segments:24,openTop:true}},{...cyl('rim',.215,.045,[0,.3375,0],'steel'),geometry:{type:'cylinder',radiusBottom:.215,radiusTop:.215,height:.045,segments:24,openTop:true,openBottom:true}},box('control',[.10,.05,.025],[0,.12,.1975],'dark'),pipe('hinge',.012,.42,[0,.365,0],'z','metal')];
for(const side of [-1,1]){const key=side<0?'leftOpen':'rightOpen';for(const open of [false,true])soup.push({...box(key+(open?'-open':'-closed'),[.205,.02,.40],[side*.1025,.365,0],'cream',{[key]:open}),pivot:[-side*.1025,0,0],rotation:[0,0,open?side*1.25:0],rotationAxis:[0,0,1]});}
for(const heating of [false,true])soup.push(box(heating?'heat-on':'heat-off',[.024,.024,.008],[0,.12,.214],heating?'red':'paper',{heating}));
add('soup-kettle','Split-lid soup service kettle',soup,[],null,null,'Two retained split lid leaves open independently for service; separate warming indication. Wide ladle-access vessel, not a rice/pressure cooker. No food, liquid, heating, thermostat, timing or food-safety simulation.');configs['soup-kettle']={state:{leftOpen:false,rightOpen:false,heating:false},actions:[toggle('toggle','leftOpen','Open / close left service lid'),toggle('right','rightOpen','Open / close right service lid'),toggle('heat','heating','Warming indication on / off')]};range('soup-kettle','leftOpen',[0,0,1],[0,-1.25],'rad',['leftOpen-closed','leftOpen-open']);
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='dining-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'dining-2026-11-30',measurement:{status:'estimated',note:'Original fictional cafeteria service equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/dining-2026-11-30.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/dining.html'};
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

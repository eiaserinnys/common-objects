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
const lift=[...wheeledFeet(.72,.46),box('chassis',[.86,.04,.60],[0,.09,0],'dark')];
for(const high of [false,true]){const pre=high?'high':'low',y=high?1.0:.65,w={high};lift.push(box(pre+'-deck',[.90,.04,.65],[0,y,0],'wood',w));for(const z of [-.20,.20]){lift.push(tube(pre+'-cross-a-'+z,[-.34,.11,z],[.34,y-.02,z],.022,'metal',w),tube(pre+'-cross-b-'+z,[.34,.11,z],[-.34,y-.02,z],.022,'metal',w));}lift.push(pipe(pre+'-pin',.03,.46,[0,(y+.09)/2,0],'z','sage',w));}
for(const braked of [false,true])lift.push(box(braked?'brake-down':'brake-up',[.18,.02,.08],[0,braked?.035:.065,.28],braked?'red':'dark',{braked}));lift.push(box('brake-link',[.025,.055,.08],[0,.0725,.25],'metal'));
add('lift-table','Scissor-lift packing table',lift,[{...surface('work-deck',.67,.80,.55),availableWhen:{high:false}},{...surface('work-deck',1.02,.80,.55),availableWhen:{high:true}}],null,null,'Retained scissor links/deck move between two heights .35 m apart. Brake before lift; lower before releasing brake. Attached supplies follow deck. No hydraulic force, capacity, safety certification or interpolation.');configs['lift-table']={state:{high:false,braked:false},actions:[{...toggle('toggle','high','Raise / lower packing deck'),requires:{braked:true},blockedMessage:'Engage brake before changing deck height.'},{...toggle('brake','braked','Engage / release brake'),requires:{high:false},blockedMessage:'Lower deck before releasing brake.'}],placementLockWhen:{braked:true},stateRules:[{when:{high:true},must:{braked:true},message:'Raised deck requires brake.'}]};range('lift-table','high',[0,1,0],[.65,1.0],'m',['low-deck','high-deck']);
const paper=[box('base',[.66,.025,.42],[0,.0125,0],'wood'),...[-.30,.30].map((x,n)=>box('cheek-'+n,[.035,.27,.27],[x,.16,-.065],'sage')),pipe('roll',.115,.56,[0,.22,-.065],'x','paper'),pipe('axle',.018,.66,[0,.22,-.065],'x','metal'),box('outfeed',[.56,.025,.20],[0,.105,.11],'metal'),box('cut-rail',[.60,.035,.025],[0,.145,.205],'dark'),...[-.285,.285].map((x,n)=>box('rail-post-'+n,[.025,.12,.025],[x,.085,.205],'metal'))];
for(const fed of [false,true]){const pre=fed?'fed':'ready',d=fed?.28:.08;paper.push(box(pre+'-paper',[.50,.005,d],[0,.12,.13+d/2],'paper',{fed}),{...box(pre+'-crank',[.025,.14,.025],[.325,.22,-.065],'dark',{fed}),pivot:[0,0,0],rotation:[fed?Math.PI/2:0,0,0],rotationAxis:[1,0,0]});}
for(const cut of [false,true])paper.push(box(cut?'blade-right':'blade-left',[.055,.055,.055],[cut?.25:-.25,.17,.205],'sage',{cut}));
add('paper-dispenser','Roll paper feeder and cutter',paper,[],null,null,'Crank/feed endpoint extends retained paper .20 m; cutter carriage traverses rail. Feed before cut, return cutter before retracting feed. No severed output, paper inventory, blade physics or motor.');configs['paper-dispenser']={state:{fed:false,cut:false},actions:[{...toggle('toggle','fed','Feed / return paper'),requires:{cut:false},blockedMessage:'Return cutter before resetting feed.'},{...toggle('cut','cut','Traverse / return cutter'),requires:{fed:true},blockedMessage:'Feed paper before cutting.'}],stateRules:[{when:{cut:true},must:{fed:true},message:'Cut endpoint requires paper feed.'}]};range('paper-dispenser','cut',[1,0,0],[-.25,.25],'m',['blade-left','blade-right']);
const seal=[...feet(.85,1.25,.72),...[-.395,.395].map((x,n)=>box('bed-rail-'+n,[.06,.08,1.25],[x,.75,0],'metal')),box('lower-brace',[.80,.04,1.15],[0,.25,0],'sage')];
for(let n=0;n<12;n++)seal.push(pipe('roller-'+n,.025,.76,[0,.79,-.55+n*.10],'x','steel'));
for(const x of [-.395,.395])seal.push(box('bridge-post-'+x,[.06,.52,.06],[x,1.03,0],'sage'));seal.push(box('bridge-top',[.85,.055,.09],[0,1.29,0],'sage'));
for(const down of [false,true]){const pre=down?'down':'up',y=down?1.095:1.22;seal.push(box(pre+'-head',[.14,.12,.25],[0,y,0],'dark',{down}),box(pre+'-stem',[.035,1.29-y,.035],[0,(1.29+y)/2,0],'metal',{down}));}
for(const passed of [false,true]){const pre=passed?'exit':'entry',z=passed?.40:-.40;seal.push(box(pre+'-carton',[.42,.22,.34],[0,.925,z],'wood',{passed}));if(passed)seal.push(box('sealed-seam',[.045,.004,.34],[0,1.037,z],'paper',{passed:true}));}
add('case-sealer','Roller carton sealing station',seal,[],null,null,'Head lowers to the sample carton top; transport shifts retained carton .80 m from entry to exit and shows tape seam. Lower head before advance; return carton before raising head. Endpoint illustration only: no continuous belt, adhesion, automatic arbitrary parcel handling or safety model.');configs['case-sealer']={state:{down:false,passed:false},actions:[{...toggle('toggle','down','Lower / raise tape head'),requires:{passed:false},blockedMessage:'Return transport endpoint before raising head.'},{...toggle('advance','passed','Advance / return sample carton'),requires:{down:true},blockedMessage:'Lower tape head before transport.'}],stateRules:[{when:{passed:true},must:{down:true},message:'Advanced carton requires lowered head.'}]};range('case-sealer','passed',[0,0,1],[-.40,.40],'m',['entry-carton','exit-carton']);
const strap=[...feet(1.10,.65,.76),box('table',[1.10,.04,.65],[0,.78,0],'steel'),...[-.51,.51].map((x,n)=>box('arch-post-'+n,[.08,.80,.08],[x,1.2,-.05],'sage')),box('arch-top',[1.10,.08,.08],[0,1.60,-.05],'sage'),box('sample',[.44,.35,.40],[0,.975,-.05],'wood'),box('control',[.14,.035,.12],[.40,.8175,.20],'dark')];
for(const tight of [false,true]){const pre=tight?'tight':'loose',w={tight},x=tight?.225:.33,top=tight?1.155:1.35,bottom=.805;strap.push(box(pre+'-top',[x*2+.01,.01,.025],[0,top,-.05],'paper',w),box(pre+'-bottom',[x*2+.01,.01,.025],[0,bottom,-.05],'paper',w));for(const side of [-1,1])strap.push(box(pre+'-side-'+side,[.01,top-bottom,.025],[side*x,(top+bottom)/2,-.05],'paper',w));}
for(const powered of [false,true])strap.push(box(powered?'power-on':'power-off',[.05,.006,.055],[.40,.838,.20],powered?'green':'cream',{powered}));
add('strapper','Arch parcel strapping machine',strap,[],null,null,'Power indication and retained loop tightening around a fixed sample. Power before tension endpoint; release loop before power-off. No actual strap feed, tension, welding, cutting, arbitrary loads or elapsed cycle.');configs.strapper={state:{powered:false,tight:false},actions:[{...toggle('toggle','powered','Machine power on / off'),requires:{tight:false},blockedMessage:'Release strap endpoint before power-off.'},{...toggle('tighten','tight','Tighten / release sample strap'),requires:{powered:true},blockedMessage:'Power machine before tensioning.'}],stateRules:[{when:{tight:true},must:{powered:true},message:'Tight strap requires power.'}]};range('strapper','tight',[1,0,0],[.33,.225],'m',['loose-side-1','tight-side-1']);
const scale=[...feet(.80,.85,.05),box('platform',[.80,.06,.85],[0,.08,0],'steel'),box('mast-brace',[.12,.05,.18],[0,.07,-.43],'metal'),box('mast',[.045,.94,.045],[0,.545,-.49],'metal'),box('display',[.27,.15,.07],[0,1.045,-.49],'sage'),box('screen',[.22,.10,.008],[0,1.045,-.451],'dark')];
for(const weighed of [false,true])for(let n=0;n<(weighed?3:1);n++)scale.push(box((weighed?'weight':'zero')+'-'+n,[weighed?.045:.10,.04,.006],[weighed?(n-1)*.065:0,1.045,-.444],'paper',{weighed}));
add('floor-scale','Large-parcel platform scale',scale,[surface('weigh-deck',.11,.70,.75)],'weighed','Weigh indication / zero','Large supported platform and separate upright display change from zero to a symbolic reading. It does not detect payload, compute mass, calibrate or print labels; attached suitcase is a geometric load probe.');
const jack=[...[-.18,.18].map((x,n)=>pipe('rear-wheel-'+n,.06,.045,[x,.06,-.55],'x','dark')),...[-.24,.24].map((x,n)=>pipe('front-wheel-'+n,.04,.045,[x,.04,.60],'x','dark')),box('chassis',[.60,.16,.30],[0,.20,-.50],'sage'),pipe('steer-axle',.022,.42,[0,.06,-.55],'x','metal'),box('rear-strut',[.07,.11,.07],[0,.105,-.55],'metal')];
for(const x of [-.24,.24])jack.push(cyl('front-guide-'+x,.022,.17,[x,.155,.60],'metal'));
for(const high of [false,true]){const pre=high?'raised':'low',y=high?.24:.12;jack.push(box(pre+'-heel',[.60,.07,.24],[0,y+.02,-.45],'sage',{high}));for(const x of [-.24,.24])jack.push(box(pre+'-fork-'+x,[.14,.06,1.10],[x,y,.18],'sage',{high}));}
jack.push(tube('handle',[0,.24,-.55],[0,1.10,-.85],.025,'metal'),pipe('grip',.025,.50,[0,1.10,-.85],'x','dark'));
add('pallet-truck','Manual pallet lifting truck',jack,[],'high','Raise / lower forks','Both retained forks/heel rise .12 m above fixed rollers. Empty forks only; no fictitious solid support between them. No pallet counted, arbitrary load binding, hydraulic pump cycle, steering, collision or rolling physics.');range('pallet-truck','high',[0,1,0],[.12,.24],'m',['low-heel','raised-heel']);
const paths=[];
for(const [short,name,key,label,parts,supportSurfaces,interactionNote] of entries){
 const id='packing-'+short;
 // Center the union of ground-contact patches, not the full clearance bounds.
 const contact=parts.filter(p=>!p.visibleWhen||Object.values(p.visibleWhen).every(v=>v===false)).flatMap(p=>{const v=mesh(p.geometry).triangles,m=worldParts({parts}).get(p.id),out=[];for(let k=0;k<v.length;k+=3){const q=point(m,v.slice(k,k+3));if(Math.abs(q[1])<1e-8)out.push(q);}return out;});
 const center=[0,2].map(k=>(Math.min(...contact.map(q=>q[k]))+Math.max(...contact.map(q=>q[k])))/2);
 for(const p of parts){if(!p.parent){p.position[0]-=center[0];p.position[2]-=center[1];}}
 for(const s of supportSurfaces)s.polygon=s.polygon.map(([x,z])=>[x-center[0],z-center[1]]);

 const extra=extras[short]||[];
 const a={schemaVersion:1,id,version:1,name,format:'metric-svg',renderer:'renderer/svg.js',units:'m',upAxis:'Y',origin:'ground-contact-center',defaultScale:[1,1,1],batch:'packing-2026-12-02',measurement:{status:'estimated',note:'Original fictional packing-room equipment; not manufacturer specifications. Nominal dimensions estimated from everyday proportions; no manufacturer measurements or external dimensional source. Bounds cover the union of authored discrete poses; active bounds are available per state. Footprint reserves authored endpoint clearance where present; intermediate swept motion is not simulated.'},provenance:{creator:'common-objects contributors',license:'CC0-1.0',note:'Original procedural geometry generated by scripts/batches/packing-2026-12-02.mjs.'},materials,state:key?{[key]:false}:{},actions:key?[{id:'toggle',type:'toggle',stateKey:key,label}]:[],parts,supportSurfaces,interactionNote,thumbnail:'thumbnail.svg',preview:'preview/packing.html'};
 Object.assign(a,configs[short]||{});
 let previous;try{previous=JSON.parse(await readFile('assets/'+id+'/asset.json'));}catch(e){if(e.code!=='ENOENT')throw e;}
 a.interior=previous?.interior||{rooms:['shop','workshop'],role:short==='paper-dispenser'?'prop':'free'};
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

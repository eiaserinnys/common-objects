import {loadScene,saveScene} from '../../renderer/model.js';
import {generateScene} from '../../renderer/interior/scene.js';
import {newSeed} from '../../renderer/interior/random.js';
import {createGLRenderer} from '../../renderer/interior/gl.js';
import {viewMatrix,projectionMatrix,projector,screenRay,planeHit,fitCamera} from '../../renderer/interior/camera.js';
import {loweredWalls,wallBoxes,floorBoxes,hiddenInstances} from '../../renderer/interior/walls.js';
import {pickInstance,descendsFrom} from '../../renderer/interior/pick.js';
import {roleOf} from '../../renderer/interior/place.js';
import {addAsset,duplicateInstance,moveInstance,dropProp,rotateInstance,removeInstance,runAction,roomAt,canMove,canRotate,canDelete} from '../../renderer/interior/edit.js';
import {loadAssets,loadRoomTypes} from './load.js';
import {lastSeed,savedScene,rememberSeed,saveSeedScene} from './storage.js';
import {attachGestures} from './gestures.js';
import {createHud} from './hud.js';
import {createCatalog} from './catalog.js';
import {exposeDebug} from './debug.js';

const root=document.documentElement,canvas=document.getElementById('scene'),QUARTER=Math.PI/2;
const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
const compact=matchMedia('(max-width: 700px)');
const size=()=>({width:canvas.clientWidth,height:canvas.clientHeight});
const color=name=>{
  const hex=getComputedStyle(root).getPropertyValue(name).trim();
  return [1,3,5].map(n=>parseInt(hex.slice(n,n+2),16)/255);
};
const colors={background:color('--color-bg'),surface:color('--color-surface'),ink:color('--color-ink'),accent:color('--color-accent')};

const app={
  ready:false,assets:null,roomTypes:null,plan:null,seed:null,instances:[],selected:null,wallMode:'cut',
  camera:{yaw:-.5,pitch:.95,distance:40,target:[0,0,0]},atHome:true,undo:[],redo:[],drag:null,
};
let renderer=null,catalog=null,sceneryKey='',frame=0;
const hud=createHud(command);

const project=()=>projector(app.camera,size());
const ray=(x,y)=>screenRay(app.camera,size(),x,y);
function visibility(){
  const lowered=loweredWalls(app.plan,app.camera,app.wallMode);
  return {lowered,hidden:hiddenInstances(app.plan,app.instances,app.assets,lowered,app.selected)};
}
function pickAt(x,y){
  const {lowered,hidden}=visibility();
  return pickInstance(ray(x,y),app.instances,app.assets,hidden,wallBoxes(app.plan,lowered));
}
function chosen(){
  const instance=app.instances.find(i=>i.id===app.selected);
  if(!instance)return null;
  const asset=app.assets.get(instance.assetId);
  return {instance,asset,can:{rotate:canRotate(asset,instance),duplicate:canDelete(instance),delete:canDelete(instance)}};
}

function render(){
  frame=0;
  if(!app.ready)return;
  const view=size(),scale=Math.min(devicePixelRatio||1,2),width=Math.round(view.width*scale),height=Math.round(view.height*scale);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const {lowered,hidden}=visibility(),key=app.seed+':'+[...lowered].join();
  if(key!==sceneryKey){renderer.setScenery([...floorBoxes(app.plan),...wallBoxes(app.plan,lowered)]);sceneryKey=key;}
  renderer.draw({
    ...colors,view:viewMatrix(app.camera),projection:projectionMatrix(view.width/view.height),
    items:app.instances.filter(i=>!hidden.has(i.id)).map(instance=>({instance,asset:app.assets.get(instance.assetId),selected:instance.id===app.selected})),
  });
  const see=project();
  hud.placeLabels(see,view);
  hud.placeSelection(chosen(),see,view,{dragging:!!app.drag,right:catalog.width()});
}
const redraw=()=>{frame||=requestAnimationFrame(render);};
function refresh(){
  hud.toolbarState({ready:app.ready,canUndo:app.undo.length>0,canRedo:app.redo.length>0,standing:app.wallMode==='full'});
  hud.selectionState(app.ready?chosen():null);
  redraw();
}

function persist(){
  if(!saveSeedScene(app.seed,saveScene(app.instances)))hud.say('이 브라우저에 저장하지 못했습니다');
}
const snapshot=()=>({seed:app.seed,instances:app.instances,selected:app.selected});
function remember(state){app.undo=[...app.undo.slice(-99),state];app.redo=[];}
function commit(instances,selected=app.selected){
  remember(snapshot());
  Object.assign(app,{instances,selected});
  persist();refresh();
}

function usePlan(seed,plan){
  Object.assign(app,{seed,plan});
  history.replaceState(null,'','#seed='+encodeURIComponent(seed));
  rememberSeed(seed);
  hud.setRooms(plan.rooms);
}
function home(){
  const view=size(),upright=view.width<view.height,{width,depth}=app.plan;
  app.camera=fitCamera({yaw:upright?-QUARTER+.14:-.5,pitch:upright?1.05:.95,distance:40,target:[0,0,0]},{x0:-width/2,x1:width/2,y1:2.4,z0:-depth/2,z1:depth/2},view,{top:16,right:12,bottom:92,left:12});
  app.atHome=true;redraw();
}
function openSeed(seed){
  const scene=generateScene(seed,app.assets,app.roomTypes),saved=savedScene(scene.seed);
  let instances=scene.instances;
  if(saved){
    try{instances=loadScene(saved,app.assets);}
    catch{hud.say('저장한 배치를 읽지 못해 새로 만들었습니다');}
  }
  Object.assign(app,{instances,selected:null});
  usePlan(scene.seed,scene.plan);
  home();refresh();
}
function travel(from,to){
  if(!from.length)return;
  const state=from.pop();
  to.push(snapshot());
  const moved=state.seed!==app.seed;
  if(moved)usePlan(state.seed,generateScene(state.seed,app.assets,app.roomTypes).plan);
  Object.assign(app,{instances:state.instances,selected:state.instances.some(i=>i.id===state.selected)?state.selected:null});
  persist();
  if(moved)home();
  refresh();
}

const editView=()=>({...visibility(),facing:Math.round(-app.camera.yaw/QUARTER)*QUARTER});
function reveal(id){
  const instance=app.instances.find(i=>i.id===id),p=project()(instance.position),view=size();
  if(p&&p.x>24&&p.x<view.width-catalog.width()-24&&p.y>24&&p.y<view.height-92)return;
  app.camera.target=[instance.position[0],0,instance.position[2]];
  app.atHome=false;redraw();
}
function add(assetId){
  const view=size(),centre=ray((view.width-catalog.width())/2,view.height/2),ground=planeHit(centre,0)?.point||app.camera.target;
  const result=addAsset(app.plan,app.instances,app.assets,assetId,[ground[0],ground[2]],editView());
  commit(result.instances,result.id);
  if(compact.matches)catalog.close();
  reveal(result.id);
}

const commands={
  regenerate(){
    remember(snapshot());
    openSeed(newSeed());
  },
  walls(){app.wallMode=app.wallMode==='cut'?'full':'cut';refresh();},
  add(){if(catalog.isOpen())catalog.close();else catalog.open(app.assets,app.roomTypes);redraw();},
  close(){catalog.close();redraw();},
  undo(){travel(app.undo,app.redo);},
  redo(){travel(app.redo,app.undo);},
  home,
  rotate(){commit(rotateInstance(app.plan,app.instances,app.assets,app.selected));},
  duplicate(){
    const result=duplicateInstance(app.plan,app.instances,app.assets,app.selected,editView());
    commit(result.instances,result.id);reveal(result.id);
  },
  delete(){
    commit(removeInstance(app.instances,app.assets,app.selected),null);
    canvas.focus();
  },
  action(id){commit(runAction(app.instances,app.assets,app.selected,id));},
};
function attempt(task){
  if(!app.ready||app.drag)return;
  try{task();}
  catch(error){hud.say(error.message);}
}
function command(name,argument){attempt(()=>commands[name](argument));}

function focusRoom(x,y){
  const point=pickAt(x,y)?.instance.position||planeHit(ray(x,y),0)?.point;
  const room=point&&roomAt(app.plan,point[0],point[2]);
  if(!room)return;
  app.camera=fitCamera({...app.camera,pitch:Math.max(app.camera.pitch,.9)},{...room.rect,y1:1.6},size(),{top:24,right:24+catalog.width(),bottom:96,left:24});
  app.atHome=false;redraw();
}

attachGestures(canvas,{
  enabled:()=>app.ready,
  canDrag(x,y){
    const current=chosen(),hit=current&&canMove(current.asset,current.instance)&&pickAt(x,y)?.instance;
    return !!hit&&(hit.id===app.selected||descendsFrom(new Map(app.instances.map(i=>[i.id,i])),hit,app.selected));
  },
  dragStart(x,y){
    const {instance,asset}=chosen(),prop=roleOf(asset)==='prop';
    const point=(prop?planeHit(ray(x,y),instance.position[1])?.point:pickAt(x,y)?.point)||instance.position;
    app.drag={before:snapshot(),prop,height:point[1],grab:[instance.position[0]-point[0],instance.position[2]-point[2]]};
  },
  drag(x,y){
    const {before,prop,height,grab}=app.drag,from=ray(x,y);
    if(prop)app.instances=dropProp(app.plan,before.instances,app.assets,app.selected,from,grab,visibility().hidden);
    else{
      const hit=planeHit(from,height);
      if(hit)app.instances=moveInstance(app.plan,before.instances,app.assets,app.selected,hit.point[0]+grab[0],hit.point[2]+grab[1]);
    }
    redraw();
  },
  dragEnd(cancelled){
    if(!app.drag)return;
    const {before}=app.drag;
    app.drag=null;
    if(cancelled)app.instances=before.instances;
    else if(app.instances!==before.instances){remember(before);persist();}
    refresh();
  },
  tap(x,y){
    app.selected=pickAt(x,y)?.instance.id||null;
    refresh();
  },
  doubleTap:focusRoom,
  orbit(dx,dy){
    app.camera.yaw+=dx*.006;app.camera.pitch=clamp(app.camera.pitch+dy*.005,.25,1.5);
    app.atHome=false;redraw();
  },
  pan(from,to){
    const a=planeHit(ray(...from),0),b=planeHit(ray(...to),0);
    if(!a||!b)return;
    const reach=[app.plan.width/2+4,0,app.plan.depth/2+4];
    app.camera.target=app.camera.target.map((v,k)=>clamp(v+a.point[k]-b.point[k],-reach[k],reach[k]));
    app.atHome=false;redraw();
  },
  zoom(factor){
    app.camera.distance=clamp(app.camera.distance*factor,2,140);
    app.atHome=false;redraw();
  },
});

for(const id of ['catalog-close','scrim'])document.getElementById(id).addEventListener('click',()=>command('close'));
addEventListener('keydown',event=>{
  if(!app.ready||event.isComposing)return;
  if(event.key==='Escape'){
    event.preventDefault();
    if(catalog.isOpen())command('close');
    else if(app.selected){app.selected=null;refresh();canvas.focus();}
    return;
  }
  if(event.target.matches('input,textarea')||catalog.modal())return;
  const modified=event.ctrlKey||event.metaKey;
  const name=modified&&event.code==='KeyZ'?(event.shiftKey?'redo':'undo')
    :modified||event.altKey?null
    :event.code==='KeyR'&&chosen()?.can.rotate?'rotate'
    :(event.key==='Delete'||event.key==='Backspace')&&chosen()?.can.delete?'delete':null;
  if(!name)return;
  event.preventDefault();command(name);
});
addEventListener('hashchange',()=>{
  const seed=new URLSearchParams(location.hash.slice(1)).get('seed');
  if(seed&&seed!==app.seed)attempt(()=>{remember(snapshot());openSeed(seed);});
});
new ResizeObserver(()=>{
  if(!app.ready)return;
  if(app.atHome)home();
  redraw();
}).observe(canvas);
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();app.ready=false;refresh();
  hud.screen('failure','화면을 다시 그리지 못했습니다',()=>location.reload());
});

async function boot(){
  delete root.dataset.error;
  hud.screen('loading');refresh();
  try{
    renderer||=createGLRenderer(canvas);
    catalog||=createCatalog({colors,opener:hud.button('add'),compact,onPick:id=>attempt(()=>add(id))});
    [app.roomTypes,app.assets]=await Promise.all([
      app.roomTypes||loadRoomTypes(new URL(root.dataset.rooms,document.baseURI)),
      app.assets||loadAssets(new URL(root.dataset.assets,document.baseURI),hud.progress),
    ]);
    app.ready=true;
    openSeed(new URLSearchParams(location.hash.slice(1)).get('seed')||lastSeed()||newSeed());
    exposeDebug({app,canvas,pickAt,project,visibility});
    hud.screen('ready');
    root.dataset.ready='true';
  }catch(error){
    app.ready=false;refresh();
    root.dataset.error=error.message;
    hud.screen('failure',error.code==='webgl'?'이 브라우저에서 WebGL2를 쓸 수 없습니다':'물건을 불러오지 못했습니다',boot);
  }
}
boot();

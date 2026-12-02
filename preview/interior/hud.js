import {boxCorners} from '../../renderer/interior/pick.js';

const $=id=>document.getElementById(id);
const EDGES=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
const area=({rect:r})=>(r.x1-r.x0)*(r.z1-r.z0);

const setDisabled=(button,disabled)=>button.setAttribute('aria-disabled',String(disabled));

const actionText=(action,state)=>action.label
  ||(action.type==='toggle'&&action.stateKey==='on'?(state.on?'Turn off':'Turn on'):action.id);

export function roving(bar){
  const buttons=[...bar.querySelectorAll('button')];
  const choose=current=>buttons.forEach(b=>b.tabIndex=b===current?0:-1);
  choose(buttons[0]);
  bar.addEventListener('focusin',event=>choose(event.target));
  bar.addEventListener('keydown',event=>{
    const step={ArrowRight:1,ArrowLeft:-1}[event.key],n=buttons.indexOf(event.target);
    const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:step?(n+step+buttons.length)%buttons.length:null;
    if(next===null)return;
    event.preventDefault();buttons[next].focus();
  });
  return choose;
}

export function createHud(command){
  const toolbar=$('toolbar'),selection=$('selection'),selectionBar=selection.querySelector('[role="toolbar"]'),labels=$('labels'),outline=$('outline-path');
  const actions=$('selection-actions'),toast=$('toast');
  let tags=[],toastTimer,shown=null;
  const held={pointer:false,focus:false};
  function expire(){
    clearTimeout(toastTimer);
    if(!held.pointer&&!held.focus)toastTimer=setTimeout(()=>toast.hidden=true,3200);
  }
  for(const [type,by,value] of [['pointerenter','pointer',true],['pointerleave','pointer',false],['focus','focus',true],['blur','focus',false]])
    toast.addEventListener(type,()=>{held[by]=value;expire();});
  roving(toolbar);roving(selectionBar);
  for(const bar of [toolbar,selection])bar.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button&&button.getAttribute('aria-disabled')!=='true')command(button.dataset.command,button.dataset.action);
  });
  const button=name=>document.querySelector(`[data-command="${name}"]`);

  function screen(state,message,retry){
    $('screen').hidden=state==='ready';
    $('loading').hidden=state!=='loading';
    $('failure').hidden=state!=='failure';
    if(state==='loading')$('progress').removeAttribute('value');
    if(state!=='failure')return;
    $('failure-text').textContent=message;
    $('retry').onclick=retry;
    $('retry').focus();
  }
  const progress=(done,total)=>{$('progress').max=total;$('progress').value=done;};

  function say(message){
    toast.textContent=message;toast.hidden=false;
    expire();
  }

  function toolbarState({ready,canUndo,canRedo,standing}){
    for(const b of toolbar.querySelectorAll('button'))setDisabled(b,!ready);
    setDisabled(button('undo'),!ready||!canUndo);
    setDisabled(button('redo'),!ready||!canRedo);
    button('walls').setAttribute('aria-pressed',String(standing));
  }

  function selectionState(chosen){
    if(!chosen){shown=null;actions.replaceChildren();return;}
    const {asset,instance,can}=chosen;
    $('selection-name').textContent=asset.name;
    selectionBar.setAttribute('aria-label','선택한 물건: '+asset.name);
    for(const name of ['rotate','duplicate','delete'])setDisabled(button(name),!can[name]);
    const key=instance.id+asset.id;
    if(shown!==key)actions.replaceChildren(...asset.actions.map(action=>{
      const b=document.createElement('button');
      b.type='button';b.className='pill';b.dataset.command='action';b.dataset.action=action.id;
      return b;
    }));
    shown=key;
    asset.actions.forEach((action,n)=>actions.children[n].textContent=actionText(action,instance.state));
  }

  function setRooms(rooms){
    tags=[...rooms].sort((a,b)=>area(b)-area(a)).map(room=>{
      const element=document.createElement('span');
      element.className='label';element.textContent=room.name;
      return {element,room};
    });
    labels.replaceChildren(...tags.map(t=>t.element));
  }

  function placeLabels(project,size){
    const used=[];
    for(const {element,room:{rect}} of tags){
      const p=project([(rect.x0+rect.x1)/2,0,(rect.z0+rect.z1)/2]);
      const w=element.offsetWidth,h=element.offsetHeight;
      const box=p&&{x0:p.x-w/2,x1:p.x+w/2,y0:p.y-h/2,y1:p.y+h/2};
      const visible=box&&box.x0>=0&&box.x1<=size.width&&box.y0>=0&&box.y1<=size.height
        &&!used.some(o=>box.x0<o.x1&&o.x0<box.x1&&box.y0<o.y1&&o.y0<box.y1);
      element.style.visibility=visible?'visible':'hidden';
      if(!visible)continue;
      used.push(box);
      element.style.transform=`translate(${Math.round(box.x0)}px,${Math.round(box.y0)}px)`;
    }
  }

  function placeSelection(chosen,project,size,{dragging,right}){
    const points=chosen&&boxCorners(chosen.asset,chosen.instance).map(project);
    const drawable=points&&points.every(Boolean);
    outline.setAttribute('d',drawable?EDGES.map(([a,b])=>`M${points[a].x} ${points[a].y}L${points[b].x} ${points[b].y}`).join(''):'');
    selection.hidden=!chosen||dragging;
    if(selection.hidden)return;
    const xs=drawable?points.map(p=>p.x):[size.width/2],ys=drawable?points.map(p=>p.y):[size.height/2];
    const w=selection.offsetWidth,h=selection.offsetHeight,floor=size.height-toolbar.offsetHeight-32-h;
    let y=Math.min(...ys)-h-12;
    if(y<8)y=Math.max(...ys)+12;
    selection.style.transform=`translate(${Math.round(clamp((Math.min(...xs)+Math.max(...xs))/2-w/2,8,size.width-right-w-8))}px,${Math.round(clamp(y,8,floor))}px)`;
  }

  return {screen,progress,say,toolbarState,selectionState,setRooms,placeLabels,placeSelection,button};
}

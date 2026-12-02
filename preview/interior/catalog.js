import {createInstance} from '../../renderer/model.js';
import {createGLRenderer} from '../../renderer/interior/gl.js';
import {FOV,viewMatrix,projectionMatrix} from '../../renderer/interior/camera.js';
import {ROOM_TYPES,STRUCTURAL_ASSETS} from '../../renderer/interior/rooms.js';
import {defaultBounds} from '../../renderer/interior/place.js';

const SIZE=192;
const $=id=>document.getElementById(id);

function thumbnails(colors){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=SIZE;
  const renderer=createGLRenderer(canvas);
  const camera={yaw:-.6,pitch:.5,distance:1/Math.sin(FOV/2),target:[0,0,0]};
  return (asset,target)=>{
    const {min,max}=defaultBounds(asset),radius=Math.hypot(...max.map((v,k)=>v-min[k]))/2;
    const instance=createInstance(asset,'thumbnail',max.map((v,k)=>-(v+min[k])/2/radius));
    instance.scale=[1/radius,1/radius,1/radius];
    renderer.draw({...colors,background:colors.surface,view:viewMatrix(camera),projection:projectionMatrix(1),items:[{asset,instance}]});
    target.getContext('2d').drawImage(canvas,0,0);
  };
}

export function createCatalog({colors,opener,narrow,onPick}){
  const dialog=$('catalog'),search=$('search'),chips=$('chips'),list=$('items'),scroll=$('catalog-scroll'),stage=$('stage');
  let entries=null,room=null;

  function filter(){
    const query=search.value.trim().toLowerCase(),members=room&&new Set(ROOM_TYPES[room].assets);
    let count=0;
    for(const {asset,element} of entries){
      element.hidden=!!(members&&!members.has(asset.id))||!!query&&!(asset.name+' '+asset.id).toLowerCase().includes(query);
      if(!element.hidden)count++;
    }
    $('empty').hidden=count>0;
  }

  function build(assets){
    const draw=thumbnails(colors);
    const observer=new IntersectionObserver(seen=>{
      for(const {isIntersecting,target} of seen)if(isIntersecting){
        observer.unobserve(target);
        draw(assets.get(target.dataset.asset),target.querySelector('canvas'));
        target.dataset.drawn='true';
      }
    },{root:scroll,rootMargin:'120px'});
    entries=[...assets.values()].filter(a=>!STRUCTURAL_ASSETS.includes(a.id)).map(asset=>{
      const element=document.createElement('li'),button=document.createElement('button'),canvas=document.createElement('canvas'),name=document.createElement('span');
      button.type='button';button.className='item';button.dataset.asset=asset.id;
      canvas.width=canvas.height=SIZE;canvas.setAttribute('aria-hidden','true');
      name.textContent=asset.name;name.lang='en';
      button.append(canvas,name);element.append(button);
      button.onclick=()=>onPick(asset.id);
      observer.observe(button);
      return {asset,element};
    });
    list.replaceChildren(...entries.map(e=>e.element));
    chips.replaceChildren(...[[null,'전체'],...Object.entries(ROOM_TYPES).map(([key,type])=>[key,type.name])].map(([key,label])=>{
      const chip=document.createElement('button');
      chip.type='button';chip.className='pill';chip.textContent=label;chip.setAttribute('aria-pressed',String(key===room));
      chip.onclick=()=>{
        room=key;
        for(const other of chips.children)other.setAttribute('aria-pressed',String(other===chip));
        scroll.scrollTop=0;
        filter();
      };
      return chip;
    }));
    filter();
  }

  search.addEventListener('input',filter);
  function close(){
    if(!dialog.open)return;
    dialog.close();stage.classList.remove('has-panel');opener.setAttribute('aria-expanded','false');
    opener.focus();
  }
  function open(assets){
    if(dialog.open)return;
    dialog.show();stage.classList.add('has-panel');opener.setAttribute('aria-expanded','true');
    if(!entries)build(assets);
    (narrow()?$('catalog-close'):search).focus();
  }
  return {open,close,isOpen:()=>dialog.open,width:()=>dialog.open&&!narrow()?dialog.offsetWidth+16:0};
}

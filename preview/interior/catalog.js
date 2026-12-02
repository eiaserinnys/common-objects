import {createInstance} from '../../renderer/model.js';
import {createGLRenderer} from '../../renderer/interior/gl.js';
import {FOV,viewMatrix,projectionMatrix} from '../../renderer/interior/camera.js';
import {roomMembers,STRUCTURAL_ASSETS} from '../../renderer/interior/rooms.js';
import {defaultBounds} from '../../renderer/interior/place.js';
import {roving} from './hud.js';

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
    renderer.draw({...colors,background:null,view:viewMatrix(camera),projection:projectionMatrix(1),items:[{asset,instance}]});
    target.getContext('2d').drawImage(canvas,0,0);
  };
}

export function createCatalog({colors,opener,compact,onPick}){
  const dialog=$('catalog'),search=$('search'),clear=$('search-clear'),chips=$('chips'),list=$('items'),scroll=$('catalog-scroll'),stage=$('stage');
  const behind=['scene','selection','toolbar'].map($);
  let entries=null,loaded=null,room=null,stopAt=null;
  const pressed=()=>chips.querySelector('[aria-pressed="true"]');

  function filter(){
    const query=search.value.trim().toLowerCase(),members=room&&new Set(roomMembers(loaded,room));
    let count=0;
    for(const {asset,element} of entries){
      element.hidden=!!(members&&!members.has(asset))||!!query&&!(asset.name+' '+asset.id).toLowerCase().includes(query);
      if(!element.hidden)count++;
    }
    $('empty').hidden=count>0;
    clear.hidden=!search.value;
  }
  function chooseRoom(key){
    room=key;
    for(const chip of chips.children)chip.setAttribute('aria-pressed',String(chip.dataset.room===(key||'')));
    scroll.scrollTop=0;
    filter();
  }

  function build(assets,roomTypes){
    loaded=assets;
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
    chips.replaceChildren(...[[null,'전체'],...roomTypes.map(type=>[type.key,type.name])].map(([key,label])=>{
      const chip=document.createElement('button');
      chip.type='button';chip.className='pill';chip.textContent=label;chip.dataset.room=key||'';
      chip.onclick=()=>chooseRoom(key);
      return chip;
    }));
    stopAt=roving(chips);
    chooseRoom(room);
  }

  search.addEventListener('input',filter);
  function emptySearch(){
    search.value='';
    filter();
    search.focus();
  }
  clear.addEventListener('click',emptySearch);
  $('show-all').addEventListener('click',()=>{
    chooseRoom(null);
    stopAt(pressed());
    emptySearch();
  });
  chips.addEventListener('focusout',event=>{if(!chips.contains(event.relatedTarget))stopAt(pressed());});

  const modal=()=>dialog.open&&compact.matches;
  const confine=()=>behind.forEach(element=>element.inert=modal());
  compact.addEventListener('change',confine);
  function close(){
    if(!dialog.open)return;
    dialog.close();stage.classList.remove('has-panel');opener.setAttribute('aria-expanded','false');
    confine();
    opener.focus();
  }
  function open(assets,roomTypes){
    if(dialog.open)return;
    dialog.show();stage.classList.add('has-panel');opener.setAttribute('aria-expanded','true');
    confine();
    if(!entries)build(assets,roomTypes);
    (compact.matches?$('catalog-close'):search).focus();
  }
  return {open,close,modal,isOpen:()=>dialog.open,width:()=>dialog.open&&!compact.matches?dialog.offsetWidth+16:0};
}

const SLOP={mouse:4,pen:6,touch:9},DOUBLE_MS=340,DOUBLE_PX=32;

export function attachGestures(canvas,handlers){
  const pointers=new Map();
  let gesture=null,lastTap=null;
  const at=event=>{const r=canvas.getBoundingClientRect();return [event.clientX-r.left,event.clientY-r.top];};
  const pair=()=>{
    const [a,b]=[...pointers.values()];
    return {middle:[(a[0]+b[0])/2,(a[1]+b[1])/2],spread:Math.hypot(a[0]-b[0],a[1]-b[1])};
  };
  canvas.addEventListener('pointerdown',event=>{
    if(!handlers.enabled())return;
    if(canvas.matches(':focus-visible'))canvas.blur();
    canvas.setPointerCapture(event.pointerId);
    const position=at(event);
    pointers.set(event.pointerId,position);
    if(pointers.size===2){
      if(gesture?.mode==='object'&&gesture.moved)handlers.dragEnd(true);
      gesture={mode:'pinch',moved:true,...pair()};
    }else if(pointers.size===1){
      const pan=event.button===2||event.button===1||event.shiftKey;
      gesture={mode:pan?'pan':handlers.canDrag(...position)?'object':'orbit',start:position,last:position,moved:false,button:event.button,slop:SLOP[event.pointerType]??4};
    }
  });
  canvas.addEventListener('pointermove',event=>{
    if(!pointers.has(event.pointerId)||!gesture)return;
    const position=at(event);
    pointers.set(event.pointerId,position);
    if(gesture.mode==='pinch'){
      if(pointers.size<2)return;
      const now=pair();
      if(now.spread>0&&gesture.spread>0)handlers.zoom(gesture.spread/now.spread);
      handlers.pan(gesture.middle,now.middle);
      Object.assign(gesture,now);
      return;
    }
    if(gesture.mode==='done'||!gesture.moved&&Math.hypot(position[0]-gesture.start[0],position[1]-gesture.start[1])<gesture.slop)return;
    if(!gesture.moved&&gesture.mode==='object')handlers.dragStart(...gesture.start);
    gesture.moved=true;
    if(gesture.mode==='object')handlers.drag(...position);
    else if(gesture.mode==='pan')handlers.pan(gesture.last,position);
    else handlers.orbit(position[0]-gesture.last[0],position[1]-gesture.last[1]);
    gesture.last=position;
  });
  const finish=(event,cancelled)=>{
    if(!pointers.delete(event.pointerId)||!gesture)return;
    if(gesture.mode==='pinch')gesture={mode:'done',moved:true};
    if(pointers.size)return;
    if(gesture.mode==='object'&&gesture.moved)handlers.dragEnd(cancelled);
    else if(!cancelled&&!gesture.moved&&gesture.button===0){
      const position=at(event),now=performance.now();
      const double=lastTap&&now-lastTap.time<DOUBLE_MS&&Math.hypot(position[0]-lastTap.position[0],position[1]-lastTap.position[1])<DOUBLE_PX;
      lastTap=double?null:{time:now,position};
      if(double)handlers.doubleTap(...position);else handlers.tap(...position);
    }
    gesture=null;
  };
  canvas.addEventListener('pointerup',event=>finish(event,false));
  canvas.addEventListener('pointercancel',event=>finish(event,true));
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    if(handlers.enabled())handlers.zoom(Math.exp(event.deltaY*(event.deltaMode===1?16:1)*(event.ctrlKey?.01:.0012)));
  },{passive:false});
  canvas.addEventListener('contextmenu',event=>event.preventDefault());
}

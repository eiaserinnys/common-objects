import {mul,transform,point} from '../geometry.js';

export const FOV=Math.PI/4;
const NEAR=.1,FAR=300;

export const viewMatrix=({distance,pitch,yaw,target})=>mul(transform([0,0,-distance]),mul(transform([0,0,0],[pitch,0,0]),mul(transform([0,0,0],[0,yaw,0]),transform(target.map(v=>-v)))));

export function projectionMatrix(aspect){
  const f=1/Math.tan(FOV/2);
  return [f/aspect,0,0,0,0,f,0,0,0,0,(FAR+NEAR)/(NEAR-FAR),-1,0,0,2*FAR*NEAR/(NEAR-FAR),0];
}

export const horizontalDirection=camera=>[-Math.sin(camera.yaw),Math.cos(camera.yaw)];

function eyeOf(camera){
  const [x,z]=horizontalDirection(camera),flat=Math.cos(camera.pitch)*camera.distance;
  return [camera.target[0]+x*flat,camera.target[1]+Math.sin(camera.pitch)*camera.distance,camera.target[2]+z*flat];
}

export function projector(camera,{width,height}){
  const view=viewMatrix(camera),focal=height/(2*Math.tan(FOV/2));
  return world=>{
    const v=point(view,world);
    return v[2]>-NEAR?null:{x:width/2+focal*v[0]/-v[2],y:height/2-focal*v[1]/-v[2]};
  };
}

export function screenRay(camera,{width,height},x,y){
  const view=viewMatrix(camera),t=Math.tan(FOV/2);
  const d=[(2*x/width-1)*t*width/height,(1-2*y/height)*t,-1];
  const world=[0,1,2].map(k=>view[k*4]*d[0]+view[k*4+1]*d[1]+view[k*4+2]*d[2]);
  const length=Math.hypot(...world);
  return {origin:eyeOf(camera),direction:world.map(v=>v/length)};
}

export function planeHit({origin,direction},height){
  const t=(height-origin[1])/direction[1];
  return Number.isFinite(t)&&t>0?{t,point:origin.map((v,k)=>v+direction[k]*t)}:null;
}

export function fitCamera(camera,box,size,inset={top:16,right:16,bottom:96,left:16}){
  const corners=[0,1,2,3,4,5,6,7].map(n=>[n&1?box.x1:box.x0,n&2?box.y1:0,n&4?box.z1:box.z0]);
  const wanted={x:(inset.left+size.width-inset.right)/2,y:(inset.top+size.height-inset.bottom)/2};
  const next={...camera,target:[(box.x0+box.x1)/2,0,(box.z0+box.z1)/2]};
  const extent=distance=>{
    const project=projector({...next,distance},size),points=corners.map(project);
    if(points.some(p=>!p))return null;
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    return {x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
  };
  for(let pass=0;pass<4;pass++){
    let low=1,high=250;
    for(let n=0;n<30;n++){
      const middle=(low+high)/2,e=extent(middle);
      if(e&&e.x1-e.x0<=size.width-inset.left-inset.right&&e.y1-e.y0<=size.height-inset.top-inset.bottom)high=middle;else low=middle;
    }
    next.distance=high;
    const e=extent(high),from=planeHit(screenRay(next,size,(e.x0+e.x1)/2,(e.y0+e.y1)/2),0),to=planeHit(screenRay(next,size,wanted.x,wanted.y),0);
    if(from&&to)next.target=next.target.map((v,k)=>v+from.point[k]-to.point[k]);
  }
  return next;
}

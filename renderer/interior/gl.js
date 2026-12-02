import {mesh,worldParts,mul,transform,point} from '../geometry.js';
import {matches} from '../metric-state.js';

const VERTEX=`#version 300 es
in vec3 position;
in vec3 color;
uniform mat4 viewProjection;
uniform mat4 model;
out vec3 surfacePosition;
out vec3 surfaceColor;
void main(){
  vec4 world=model*vec4(position,1.0);
  surfacePosition=world.xyz;
  surfaceColor=color;
  gl_Position=viewProjection*world;
}`;
const FRAGMENT=`#version 300 es
precision highp float;
in vec3 surfacePosition;
in vec3 surfaceColor;
uniform bool outline;
uniform vec4 ink;
uniform vec4 tint;
out vec4 result;
void main(){
  if(outline){result=ink;return;}
  vec3 normal=normalize(cross(dFdx(surfacePosition),dFdy(surfacePosition)));
  float light=0.66+0.38*max(dot(normal,normalize(vec3(0.35,0.85,0.4))),0.0);
  result=vec4(mix(surfaceColor*light,tint.rgb,tint.a),1.0);
}`;

function compile(gl){
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  gl.bindAttribLocation(program,0,'position');gl.bindAttribLocation(program,1,'color');
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  return program;
}

function assetVertices(asset,state){
  const triangles=[],lines=[],parts=worldParts(asset);
  for(const part of asset.parts){
    if(!matches(part.visibleWhen,state))continue;
    const matrix=parts.get(part.id),geometry=mesh(part.geometry),material=asset.materials[part.material];
    const emission=state.on?material.emissionWhenOn||0:0,color=material.color.map(v=>Math.min(1,v+emission*.3));
    for(const [source,target] of [[geometry.triangles,triangles],[geometry.lines,lines]])
      for(let n=0;n<source.length;n+=3)target.push(...point(matrix,source.slice(n,n+3)),...color);
  }
  return {triangles,lines};
}

function boxVertices(boxes){
  const triangles=[],lines=[];
  for(const {min,max,color,outline} of boxes){
    const size=max.map((v,k)=>v-min[k]),middle=max.map((v,k)=>(v+min[k])/2),geometry=mesh({type:'box',size});
    for(const [source,target] of [[geometry.triangles,triangles],[outline?geometry.lines:[],lines]])
      for(let n=0;n<source.length;n+=3)target.push(source[n]+middle[0],source[n+1]+middle[1],source[n+2]+middle[2],...color);
  }
  return {triangles,lines};
}

export function createGLRenderer(canvas){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
  if(!gl)throw Object.assign(Error('WebGL2 unavailable'),{code:'webgl'});
  const program=compile(gl),uniform=name=>gl.getUniformLocation(program,name);
  const locations={viewProjection:uniform('viewProjection'),model:uniform('model'),outline:uniform('outline'),ink:uniform('ink'),tint:uniform('tint')};
  const variants=new WeakMap();
  let scenery=null;
  function upload(data){
    const array=gl.createVertexArray(),buffer=gl.createBuffer();
    gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    for(const index of [0,1]){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,3,gl.FLOAT,false,24,index*12);}
    gl.bindVertexArray(null);
    return {array,buffer,count:data.length/6};
  }
  const uploadBoth=({triangles,lines})=>({triangles:upload(triangles),lines:upload(lines)});
  function variant(asset,state){
    if(!variants.has(asset))variants.set(asset,new Map());
    const cache=variants.get(asset),key=JSON.stringify(state);
    if(!cache.has(key))cache.set(key,uploadBoth(assetVertices(asset,state)));
    return cache.get(key);
  }
  function setScenery(boxes){
    for(const old of scenery?Object.values(scenery):[]){gl.deleteVertexArray(old.array);gl.deleteBuffer(old.buffer);}
    scenery=uploadBoth(boxVertices(boxes));
  }
  function draw({view,projection,items,background,ink,accent}){
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(...background?[...background,1]:[0,0,0,0]);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.useProgram(program);
    gl.uniformMatrix4fv(locations.viewProjection,false,mul(projection,view));
    const identity=transform();
    const batches=items.map(({asset,instance,selected})=>({buffers:variant(asset,instance.state),model:transform(instance.position,instance.rotation,instance.scale),selected}));
    if(scenery)batches.unshift({buffers:scenery,model:identity});
    for(const outline of [false,true]){
      gl.uniform1i(locations.outline,outline);
      if(outline){gl.disable(gl.POLYGON_OFFSET_FILL);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,background?gl.SRC_ALPHA:gl.ONE,gl.ONE_MINUS_SRC_ALPHA);}
      else{gl.disable(gl.BLEND);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);}
      for(const {buffers,model,selected} of batches){
        const part=outline?buffers.lines:buffers.triangles;
        gl.uniformMatrix4fv(locations.model,false,model);
        gl.uniform4f(locations.tint,...accent,selected?.28:0);
        gl.uniform4f(locations.ink,...(selected?accent:ink),selected?1:.62);
        gl.bindVertexArray(part.array);
        gl.drawArrays(outline?gl.LINES:gl.TRIANGLES,0,part.count);
      }
    }
    gl.bindVertexArray(null);
  }
  return {draw,setScenery};
}

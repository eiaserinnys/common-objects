const CELL=1.2;
const CORRIDOR='corridor';
const OUTSIDE='outside';
const MIN_COLUMN=3,MIN_SPLIT_DEPTH=8,MIN_ROOM_DEPTH=4;

function segmentsFor(random,width,depth,corridorZ){
  const strips=[{x0:0,x1:width,z0:0,z1:corridorZ,front:'z1'},{x0:0,x1:width,z0:corridorZ+2,z1:depth,front:'z0'}];
  const corridor=[{x0:0,x1:width,z0:corridorZ,z1:corridorZ+2}];
  if(width<20||!random.chance(.5))return {segments:strips,corridor};
  const strip=random.pick(strips),x=random.int(5,width-7);
  corridor.push({x0:x,x1:x+2,z0:strip.z0,z1:strip.z1});
  const segments=strips.flatMap(s=>s===strip?[{...s,x1:x},{...s,x0:x+2}]:[s]);
  return {segments,corridor};
}

function allotColumns(random,segments){
  const slots=segments.map(s=>{
    const width=s.x1-s.x0,deep=s.z1-s.z0>=MIN_SPLIT_DEPTH,max=Math.floor(width/MIN_COLUMN);
    return {segment:s,width,deep,max,columns:Math.min(max,Math.ceil(width/8)),splits:0};
  });
  const sum=value=>slots.reduce((total,slot)=>total+value(slot),0);
  const capacity=sum(s=>s.max*(s.deep?2:1));
  const comfortable=Math.round(sum(s=>s.width*(s.segment.z1-s.segment.z0))/20);
  const most=Math.max(10,Math.min(18,capacity,comfortable));
  const target=random.int(Math.max(10,most-3),most);
  while(sum(s=>s.columns+s.splits)<target){
    const wider=slots.filter(s=>s.columns<s.max).sort((a,b)=>b.width/b.columns-a.width/a.columns)[0];
    const splittable=slots.filter(s=>s.deep&&s.splits<s.columns);
    const long=splittable.filter(s=>s.segment.z1-s.segment.z0>1.6*s.width/s.columns);
    if(long.length&&random.chance(.7))random.pick(long).splits++;
    else if(splittable.length&&(!wider||random.chance(.35)))random.pick(splittable).splits++;
    else if(wider)wider.columns++;
    else break;
  }
  return slots;
}

function columnWidths(random,width,count){
  const widths=Array(count).fill(MIN_COLUMN);
  for(let rest=width-MIN_COLUMN*count;rest>0;rest--){
    const low=Math.min(...widths),open=widths.flatMap((w,n)=>w<=low+1?[n]:[]);
    widths[random.pick(open)]++;
  }
  return random.shuffle(widths);
}

function roomRects(random,slots){
  return slots.flatMap(({segment,width,columns,splits})=>{
    const split=new Set(random.shuffle([...Array(columns).keys()]).slice(0,splits));
    let x=segment.x0;
    return columnWidths(random,width,columns).flatMap((w,n)=>{
      const rect={x0:x,x1:x+w,z0:segment.z0,z1:segment.z1};
      x+=w;
      if(!split.has(n))return [rect];
      const front=random.int(MIN_ROOM_DEPTH,segment.z1-segment.z0-MIN_ROOM_DEPTH);
      const cut=segment.front==='z1'?segment.z1-front:segment.z0+front;
      return [{...rect,z1:cut},{...rect,z0:cut}];
    });
  });
}

function gridOf(width,depth,corridor,rooms){
  const cells=Array.from({length:width},()=>Array(depth).fill(OUTSIDE));
  const fill=(r,id)=>{for(let x=r.x0;x<r.x1;x++)for(let z=r.z0;z<r.z1;z++)cells[x][z]=id;};
  for(const r of corridor)fill(r,CORRIDOR);
  for(const room of rooms)fill(room.cells,room.id);
  return (x,z)=>cells[x]?.[z]||OUTSIDE;
}

function sharedEdges(spaceAt,room,other){
  const edges=[],r=room.cells;
  for(let x=r.x0;x<r.x1;x++){
    if(spaceAt(x,r.z0-1)===other)edges.push({axis:'x',line:r.z0,at:x,inward:1});
    if(spaceAt(x,r.z1)===other)edges.push({axis:'x',line:r.z1,at:x,inward:-1});
  }
  for(let z=r.z0;z<r.z1;z++){
    if(spaceAt(r.x0-1,z)===other)edges.push({axis:'z',line:r.x0,at:z,inward:1});
    if(spaceAt(r.x1,z)===other)edges.push({axis:'z',line:r.x1,at:z,inward:-1});
  }
  return edges;
}

function connectRooms(random,spaceAt,rooms){
  const doors=[],reached=new Set();
  const connect=(room,other)=>{
    const edges=sharedEdges(spaceAt,room,other);
    if(!edges.length)return false;
    doors.push({...random.pick(edges),span:1,between:[other,room.id],into:room.id});
    reached.add(room.id);
    return true;
  };
  for(const room of rooms)connect(room,CORRIDOR);
  for(let grew=true;grew&&reached.size<rooms.length;){
    grew=false;
    for(const room of rooms.filter(r=>!reached.has(r.id)))
      if(random.shuffle([...reached]).some(other=>connect(room,other)))grew=true;
  }
  if(reached.size<rooms.length)throw Error('Unreachable room in generated plan');
  return doors;
}

function exteriorSides(rect,width,depth){
  return [
    rect.z0===0&&{axis:'x',line:0,from:rect.x0,to:rect.x1,inward:1},
    rect.z1===depth&&{axis:'x',line:depth,from:rect.x0,to:rect.x1,inward:-1},
    rect.x0===0&&{axis:'z',line:0,from:rect.z0,to:rect.z1,inward:1},
    rect.x1===width&&{axis:'z',line:width,from:rect.z0,to:rect.z1,inward:-1},
  ].filter(Boolean);
}

function windowsFor(random,rooms,corridor,width,depth,entrance){
  const windows=[];
  const add=(side,at,into)=>windows.push({axis:side.axis,line:side.line,at,inward:side.inward,span:2,between:[OUTSIDE,into],into});
  for(const room of rooms)for(const side of exteriorSides(room.cells,width,depth)){
    const length=side.to-side.from;
    if(length<2||!random.chance(.85))continue;
    if(length>=6){add(side,side.from+random.int(0,length/2-2|0),room.id);if(random.chance(.7))add(side,side.to-2-random.int(0,length/2-2|0),room.id);}
    else add(side,side.from+random.int(0,length-2),room.id);
  }
  for(const rect of corridor)for(const side of exteriorSides(rect,width,depth))
    if(side.to-side.from===2&&!(side.axis===entrance.axis&&side.line===entrance.line))add(side,side.from,CORRIDOR);
  return windows;
}

function wallRuns(spaceAt,width,depth){
  const runs=[];
  const scan=(axis,lines,length,sides)=>{
    for(let line=0;line<=lines;line++){
      let open=null;
      for(let at=0;at<=length;at++){
        let kind=null;
        if(at<length){
          const [a,b]=sides(line,at);
          if(a!==b)kind=a===OUTSIDE?'low':b===OUTSIDE?'high':'inner';
        }
        if(open&&open.kind!==kind){runs.push({axis,line,from:open.from,to:at,kind:open.kind});open=null;}
        if(kind&&!open)open={kind,from:at};
      }
    }
  };
  scan('x',depth,width,(z,x)=>[spaceAt(x,z-1),spaceAt(x,z)]);
  scan('z',width,depth,(x,z)=>[spaceAt(x-1,z),spaceAt(x,z)]);
  return runs;
}

function toMetres(width,depth){
  const x=v=>Math.round((v-width/2)*CELL*1000)/1000,z=v=>Math.round((v-depth/2)*CELL*1000)/1000;
  const rect=r=>({x0:x(r.x0),x1:x(r.x1),z0:z(r.z0),z1:z(r.z1)});
  const along=(axis,v)=>axis==='x'?x(v):z(v),across=(axis,v)=>axis==='x'?z(v):x(v);
  const opening=o=>({axis:o.axis,line:across(o.axis,o.line),from:along(o.axis,o.at),to:along(o.axis,o.at+o.span),between:o.between,into:o.into,
    yaw:o.axis==='x'?(o.inward>0?0:Math.PI):o.inward*Math.PI/2});
  const wall=(w,n)=>({id:'wall-'+(n+1),axis:w.axis,line:across(w.axis,w.line),from:along(w.axis,w.from),to:along(w.axis,w.to),
    outward:w.kind==='inner'?null:w.axis==='x'?[0,w.kind==='low'?-1:1]:[w.kind==='low'?-1:1,0]});
  return {rect,opening,wall};
}

export function generatePlan(random){
  const width=random.int(18,26),depth=random.int(12,18),corridorZ=random.int(4,depth-6);
  const {segments,corridor}=segmentsFor(random,width,depth,corridorZ);
  const rooms=roomRects(random,allotColumns(random,segments)).map((cells,n)=>({id:'room-'+(n+1),cells}));
  const spaceAt=gridOf(width,depth,corridor,rooms);
  const west=random.chance(.5);
  const entrance={axis:'z',line:west?0:width,at:corridorZ+random.int(0,1),inward:west?1:-1,span:1,between:[OUTSIDE,CORRIDOR],into:CORRIDOR};
  const doors=[entrance,...connectRooms(random,spaceAt,rooms)];
  const windows=windowsFor(random,rooms,corridor,width,depth,entrance);
  const metres=toMetres(width,depth);
  const distance=room=>Math.abs((west?room.cells.x0:width-room.cells.x1))+Math.abs((room.cells.z0+room.cells.z1)/2-entrance.at);
  const nearEntrance=doors.filter(d=>d.between[0]===CORRIDOR).map(d=>rooms.find(r=>r.id===d.into)).sort((a,b)=>distance(a)-distance(b))[0];
  return {
    cell:CELL,width:Math.round(width*CELL*1000)/1000,depth:Math.round(depth*CELL*1000)/1000,
    rooms:rooms.map(room=>({id:room.id,rect:metres.rect(room.cells)})),
    corridor:corridor.map(metres.rect),
    doors:doors.map((d,n)=>({instanceId:'door-'+(n+1),...metres.opening(d)})),
    windows:windows.map((w,n)=>({instanceId:'window-'+(n+1),...metres.opening(w)})),
    walls:wallRuns(spaceAt,width,depth).map(metres.wall),
    entranceRoom:nearEntrance.id,
  };
}

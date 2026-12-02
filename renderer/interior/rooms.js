export const DOOR='architecture-doorway';
export const WINDOW='architecture-window';
export const STRUCTURAL_ASSETS=[DOOR,WINDOW];

const of=(prefix,names)=>names.split(' ').map(name=>prefix+'-'+name);

const architecture=names=>of('architecture',names);
const cooking=of('cooking','range extractor rice-cooker microwave processor toaster');
const kitchen=of('kitchen','cutting-board serving-tray butter-dish bread-box salt-cellar oil-cruet utensil-crock napkin-holder scale pepper-mill');
const baking=of('baking','rolling-pin whisk measuring-spoon measuring-jug funnel pastry-brush bench-scraper cookie-cutter muffin-tin cooling-rack');
const beverage=of('beverage','teapot dripper filter-holder french-press hand-grinder tamper knock-box tea-infuser tea-tin coaster-rack');
const cafe=of('cafe','service-counter refrigerator espresso-machine pastry-display pedestal-table dining-chair menu-board sorting-bin queue-rail service-sink');
const bakery=of('bakery','deck-oven dishwasher mixer sheeter proofer slicer tray-rack ingredient-bin freezer divider');
const dining=of('dining','hot-well plate-elevator beverage-urn tray-return soup-kettle');
const sanitary=of('sanitary','toilet vanity shower bathtub bidet mirror-cabinet towel-warmer shower-seat grab-rail hand-dryer');
const bathroom=of('bathroom','riser soap-dish dispenser cup toothbrush toothpaste tissue-box cotton-jar comb mirror');
const living=of('living','sofa recliner coffee-table storage-ottoman media-console floor-lamp television privacy-screen coat-stand nesting-tables');
const bedroom=of('bedroom','bed nightstand wardrobe chest dressing-desk mirror luggage-rack suitcase fan air-purifier');
const family=of('family','crib changing-station high-chair stroller play-enclosure nursing-glider bottle-warmer diaper-pail');
const reading=of('reading','carrel book-trolley scanner microfilm-reader periodical-display atlas-stand');
const stationery=of('stationery','letter-tray stapler hole-punch tape-dispenser sharpener pencil ruler eraser bookend bin');
const workplace=of('workplace','desk task-chair terminal tower whiteboard lockers shredder water-dispenser meeting-table flat-file');
const office=of('office','credenza printer paper-cart archive-shelf sorting-table');
const utility=of('utility','washer cleaning-cabinet drying-rack folding-table ironing-board linen-cart changing-bench mop-stand dehumidifier step-platform');
const cleaning=of('cleaning','bucket dustpan hand-brush spray-bottle sponge squeegee lint-roller laundry-basket clothespin washboard');
const music=of('music','upright-piano drum-kit vibraphone harp cello guitar amplifier microphone music-stand metronome');
const games=of('games','dice domino rook checkers dice-cup tile-rack card-shoe hourglass peg-board game-box');
const recreation=of('recreation','billiards foosball table-tennis arcade pinball shuffleboard');
const fitness=of('fitness','yoga-mat yoga-block dumbbell kettlebell pushup-bar ab-wheel foam-roller massage-tool balance-board stretch-strap');
const wellness=of('wellness','couch parallel-bars training-stairs wheelchair walking-frame cycle shoulder-wheel overbed-table stadiometer transfer-hoist');
const sewing=of('sewing','thread-spool pincushion scissors thimble seam-ripper tape-measure needle-case box embroidery-hoop iron');
const textile=of('textile','sewing-machine overlocker floor-loom dress-form fabric-rack steam-press garment-steamer cloth-cutter bobbin-winder quilting-frame');
const repair=of('repair','bicycle service-stand truing-stand floor-pump bench-vise drill-press compressor shop-vacuum parts-washer tool-panel mechanic-stool');
const gardening=of('gardening','watering-can trowel cultivator dibber seed-tray plant-label pruners sieve moisture-meter pot-caddy');
const retail=of('retail','gondola produce conveyor register scale trolley basket-stand gate chiller bulk-dispenser');
const salon=of('salon','styling-chair backwash hood-dryer manicure-table towel-cabinet nail-hood');
const petcare=of('petcare','grooming-table wash-tub kennel cat-tree exercise-wheel litter-tray feeder carrier blower access-ramp');
const lobby=of('lobby','mail-bank parcel-drop hand-truck intercom visitor-kiosk umbrella-rack turnstile shoe-polisher');
const plant=of('plant','air-handler water-heater booster-skid expansion-vessel water-softener distribution-panel duct-damper plate-exchanger condensate-station cable-ladder');

const type=(name,color,minArea,count,groups,extra={})=>({name,color,minArea,count,assets:[...new Set(groups.flat())],pairs:[],...extra});
const seats=(table,seat,min,max)=>({table,seat,count:[min,max]});

export const ROOM_TYPES={
  living:type('거실','#d9c3a0',24,[13,20],[living,architecture('shelf sconce radiator blind switch beam-bay wall'),['desk-lamp','beverage-teapot','beverage-coaster-rack','bathroom-tissue-box','games-game-box','games-hourglass','gardening-watering-can','gardening-pot-caddy']]),
  bedroom:type('침실','#c9bfd6',18,[13,19],[bedroom,architecture('sconce radiator blind switch shelf'),['desk-lamp','living-floor-lamp','cafe-dining-chair','bathroom-mirror','bathroom-tissue-box','bathroom-comb','bathroom-cotton-jar','cleaning-lint-roller']],{pairs:[seats('bedroom-dressing-desk','cafe-dining-chair',1,1)]}),
  family:type('아이방','#f0d3b8',18,[13,19],[family,architecture('radiator blind switch sconce'),['games-dice','games-domino','games-game-box','cleaning-laundry-basket','bathroom-tissue-box','living-storage-ottoman','bedroom-chest']]),
  kitchen:type('주방','#d6cfae',22,[17,24],[cooking,kitchen,baking,beverage,architecture('shelf pendant blind switch'),['cafe-service-counter','cafe-service-sink','cafe-refrigerator','cafe-sorting-bin','utility-folding-table','office-sorting-table']]),
  dining:type('식당','#cfae8c',22,[14,21],[dining,architecture('pendant sconce blind switch beam-bay'),['cafe-pedestal-table','cafe-dining-chair','cafe-menu-board','cafe-sorting-bin','workplace-meeting-table','family-high-chair','office-credenza','kitchen-serving-tray','kitchen-napkin-holder','kitchen-salt-cellar','kitchen-pepper-mill','beverage-teapot']],{pairs:[seats('workplace-meeting-table','cafe-dining-chair',4,6),seats('cafe-pedestal-table','cafe-dining-chair',2,4)]}),
  bathroom:type('욕실','#b9d2d4',17,[13,19],[sanitary,bathroom,architecture('shelf radiator blind switch'),['utility-changing-bench','cleaning-laundry-basket']]),
  study:type('서재','#b99f7f',18,[14,20],[reading,stationery,architecture('shelf sconce blind switch radiator'),['desk-lamp','workplace-task-chair','office-archive-shelf','workplace-flat-file','living-recliner']],{pairs:[seats('reading-carrel','workplace-task-chair',1,1)]}),
  office:type('사무실','#b8c2c8',24,[15,22],[workplace,office,stationery,architecture('wall blind switch')],{pairs:[seats('workplace-meeting-table','workplace-task-chair',4,6),seats('workplace-desk','workplace-task-chair',1,1)]}),
  laundry:type('세탁실','#c4d6cc',18,[14,20],[utility,cleaning,architecture('shelf switch blind')]),
  music:type('음악실','#c7a6a0',22,[12,17],[music,architecture('sconce blind switch wall'),['cafe-dining-chair','living-nesting-tables']]),
  play:type('놀이방','#a9c2a4',26,[14,20],[games,recreation,architecture('sconce pendant switch'),['cafe-pedestal-table','cafe-dining-chair','living-storage-ottoman','living-coffee-table']],{pairs:[seats('cafe-pedestal-table','cafe-dining-chair',2,3)]}),
  fitness:type('운동실','#aab4c4',24,[14,20],[fitness,wellness,architecture('wall blind switch radiator'),['utility-changing-bench','bedroom-mirror','workplace-water-dispenser']]),
  workshop:type('공방','#c2b194',24,[16,23],[sewing,textile,repair,architecture('shelf beam-bay switch blind'),['utility-folding-table','office-sorting-table']],{pairs:[seats('utility-folding-table','repair-mechanic-stool',1,2)]}),
  greenhouse:type('온실','#a8bd8d',20,[14,21],[gardening,architecture('beam-bay shelf pendant'),['utility-folding-table','office-sorting-table','cafe-service-sink','utility-step-platform','retail-produce','office-paper-cart','cleaning-bucket']]),
  cafe:type('카페','#c79f7b',26,[17,24],[cafe,bakery,beverage,architecture('pendant sconce beam-bay switch blind')],{pairs:[seats('cafe-pedestal-table','cafe-dining-chair',2,3)]}),
  shop:type('상점','#d3c9b6',24,[13,19],[retail,architecture('beam-bay switch sconce'),['bakery-tray-rack','office-archive-shelf','lobby-umbrella-rack','cafe-queue-rail','beverage-tea-tin','games-game-box','bathroom-dispenser']]),
  salon:type('미용실','#d8b6c1',22,[14,20],[salon,architecture('wall blind switch sconce'),['sanitary-hand-dryer','sanitary-towel-warmer','bedroom-mirror','living-sofa','utility-linen-cart','office-credenza','cafe-dining-chair','bathroom-comb','bathroom-dispenser','bathroom-mirror','cleaning-spray-bottle']],{pairs:[seats('salon-manicure-table','cafe-dining-chair',1,1)]}),
  pet:type('반려동물실','#d9cb98',20,[13,18],[petcare,architecture('shelf switch blind'),['cleaning-bucket','cleaning-lint-roller','utility-folding-table','cleaning-hand-brush','cleaning-spray-bottle']]),
  lobby:type('로비','#c9c6bd',17,[13,18],[lobby,architecture('sconce switch wall'),['living-sofa','living-coffee-table','living-coat-stand','cafe-queue-rail','reading-periodical-display','workplace-water-dispenser','living-privacy-screen','stationery-bin','beverage-coaster-rack']]),
  plantroom:type('기계실','#a9aaa2',20,[13,17],[plant,architecture('wall switch beam-bay'),['utility-mop-stand','repair-compressor','repair-shop-vacuum','cleaning-bucket','cleaning-dustpan']]),
};

export const ROLE_OVERRIDES={
  'architecture-wall':'partition',
  'workplace-meeting-table':'center','recreation-billiards':'center','recreation-foosball':'center','recreation-table-tennis':'center',
  'cafe-pedestal-table':'center','living-coffee-table':'center','music-drum-kit':'center','wellness-parallel-bars':'center',
  'cooking-microwave':'prop','workplace-terminal':'prop','retail-register':'prop','retail-scale':'prop','bakery-slicer':'prop',
  'repair-drill-press':'prop','repair-truing-stand':'prop','reading-scanner':'prop','reading-microfilm-reader':'prop',
  'cafe-pastry-display':'prop','dining-beverage-urn':'prop','cafe-espresso-machine':'prop',
  'sanitary-shower-seat':'free','lobby-umbrella-rack':'free','utility-dehumidifier':'free','plant-condensate-station':'free',
};

export const MOUNT_HEIGHTS={
  'architecture-shelf':1.45,'architecture-sconce':1.65,'architecture-radiator':.45,'architecture-switch':1.15,
  'architecture-blind':2.25,'cooking-extractor':1.9,'repair-tool-panel':1.45,'plant-distribution-panel':1.35,'plant-cable-ladder':1.2,
};

export function assignRoomTypes(random,plan){
  const others=Object.keys(ROOM_TYPES).filter(key=>key!=='lobby');
  const chosen=random.shuffle([...others,'bedroom','bathroom']).slice(0,plan.rooms.length-1);
  const area=room=>(room.rect.x1-room.rect.x0)*(room.rect.z1-room.rect.z0);
  const free=new Set(plan.rooms.filter(room=>room.id!==plan.entranceRoom));
  const assigned=new Map([[plan.entranceRoom,'lobby']]);
  for(const key of chosen.sort((a,b)=>ROOM_TYPES[b].minArea-ROOM_TYPES[a].minArea)){
    const rooms=[...free],fitting=rooms.filter(room=>area(room)>=ROOM_TYPES[key].minArea);
    const room=fitting.length?random.pick(fitting):rooms.sort((a,b)=>area(b)-area(a))[0];
    free.delete(room);assigned.set(room.id,key);
  }
  return plan.rooms.map(room=>{const key=assigned.get(room.id),{name,color}=ROOM_TYPES[key];return {...room,type:key,name,color};});
}

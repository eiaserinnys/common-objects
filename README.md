# Common Objects

Reusable props, furniture, fixtures, equipment and machines for everyday home, office and commercial interiors, with a Colorfigures SVG player. The default preview is the published **Lo-fi night room r2**, with its orbit camera, zoom up to 400%, Night/Light theme, lamp poses, turntable, room ambiance, drawer, see-through wiring and labels.

## Tracks

This repository has two tracks.

- **Low-poly track**: everything outside `high-poly/` — `assets/` and `assets/catalog.json`, `preview/`, `renderer/`, `scripts/`, `sources/` and `docs/`. Existing asset ids, paths and files stay unchanged. The scheduled production cycle and the scheduled interior republish read only this track.
- **High-poly track**: `high-poly/`, for high-resolution meshes of the same objects; see [high-poly/README.md](high-poly/README.md).

Low-poly sources, catalog, previews, renderer and build scripts never read or refer to `high-poly/`. The only connection is one-way: a high-poly entry may point at a low-poly asset id.

## Collection scope and production planning

Select new work from the whole collection's gaps in space, scale and function. Review the [production policy](docs/production-policy.md), [catalog balance](docs/catalog-balance.md) and [complete inventory](docs/catalog-inventory-2026-12-15.md). The guest-room conversion set brings the total to **344 independent metric sources (113 small, 64 medium, 167 large)** plus one original room and 18 compound groups: **363 registrations**. [Two new conversion mechanisms](docs/guest-2026-12-15.md) combine with twelve reused instances from ten sources in a fourteen-instance room, with four new-source poses and three support relations. Open [the guest-room SVG preview](preview/guest.html) locally. Room hints are verified in the existing interior add list. Estimated geometry and discrete poses are not GLB exports, installation guidance or load certification.

Favor coherent mixed-size interior scenes and quality over a fixed ten-object count. Keep useful small props, but do not fill batches with easy small variants. Room assemblies, their components and reused objects must not inflate new-object totals. Technical placement, interaction and validation requirements remain unchanged.

## Run

Node.js 20+ and Python 3. No npm dependencies or install step.

```sh
npm run validate
npm test
npm run build
npm run dev
```

Open http://localhost:8000/preview/ for the room. Choose **Study lamp ↗** to open the original collection lamp, now drawn with SVG. Its estimated 24 × 48 × 26 cm geometry, on/off state, rotation, independent duplicates and browser-local arrangement storage are preserved. Existing saved v1 arrangements remain supported.

Build output is dist/; serve it with `python3 -m http.server 8000 --directory dist`. Both players use relative local sources, including when served under a subdirectory.

## Random interior

`npm run dev`, then open http://localhost:8000/preview/interior.html. A seed builds a large single floor: rooms along a corridor, joined by doors, furnished with the catalog's metric assets. Room types live in `assets/interior-rooms.json` and each asset names its rooms in `asset.json` ([interior hints](docs/asset-spec.md#interior-hints)), so new assets and room types join without code changes. Drag empty space to orbit, right-drag, Shift-drag or two fingers to pan, wheel or pinch to zoom, double-click a room to move into it. Click an object to rotate, duplicate, delete or run its actions, and drag it to move it; small objects can be dropped onto furniture. Shortcuts: R, Delete, Esc, Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z. The seed is kept in the `#seed=` address and edits are saved in the browser.

```sh
npm run build-interior
python3 -m http.server 8000 --directory dist/interior
python3 scripts/interior-browser-check.py --bundle dist/interior --out dist/interior-shots
python3 scripts/interior-browser-check.py --url https://pages.eiaserinnys.me/d/common-objects-interior/ --smoke --out dist/interior-smoke
```

The build writes a static bundle that also works under a subdirectory, with the source commit and asset count in `build.json`; `node scripts/build-interior.mjs --out <folder>` chooses another folder and empties it first. The browser check needs Python Playwright with its Chromium.

With `--smoke`, usable with either `--bundle` or `--url`, the check opens only the wide first screen, requires no browser errors and writes no `operations.md`.

## Assets

`assets/catalog.json` registers 357 entries: three preservation-preparation sources, three entry dirt/wet-transition sources, four office finishing/presentation sources, four commercial cold-preparation sources, four assisted-bathing sources, six indoor plant-workroom sources, six dressing/cloakroom sources, six packing/dispatch sources, six reading/reference sources, five shared-dining service sources, eight family-care sources, six recreation sources, six salon-service sources, ten pet-care sources, six cooking sources, ten textile studio sources, ten building-service plant sources, eight shared-building service sources, ten music instrument/equipment sources, eleven cycle-repair sources, ten wellness furniture/equipment sources, ten retail furniture/equipment sources, ten architecture/installed-fixture sources, ten workplace furniture/equipment sources, ten bakery equipment sources, ten bedroom furnishings and equipment sources, ten sanitary fixtures and equipment sources, ten living/waiting furniture and equipment sources, ten utility furniture/equipment anchors, ten café furniture/fixture/equipment anchors, five office furniture/equipment anchors, ten home exercise props, ten tea and coffee tools, ten home baking tools, ten tabletop game props, ten indoor gardening props, ten cleaning/laundry props, ten stationery props, ten bathroom props, ten kitchen props, ten sewing props, the metric study lamp, the complete room and its 18 component groups (16 scene blocks, floor/rug, and see-through mechanisms). Original compound groups such as windowsill/cat and shelf/pothos are kept together to preserve the published geometry and animation.

All placeable entries use **1 unit = 1 metre**, Y-up and default scale [1,1,1].

- `metric-svg`: metre-based JSON geometry rendered by `renderer/svg.js`. Study lamp v2 retains its v1 parts and dimensions; the immutable v1 source is `assets/desk-lamp/versions/1.json`.
- `procedural-svg`: original SVG-generating functions in `assets/lofi-night-room/`, with metre placement dimensions/bounds and a shared calibration. Raw Z-up drawing coordinates are preserved under sourceCoordinates; they are converted to right-handed Y-up metres using one uniform 0.75/28 scale. Each component's metadata points to its defining source and shared library. Load the room library's ordered `sourceFiles`, then call its entry function with the published state, palette and lamp geometry as applicable. The UI lifecycle is separate in `preview/room.js`.
- `renderer/colorfigures/`: shared projection, SVG primitives, page shell, labels and see-through support.
- `sources/colorfigures/`: byte-preserved published HTML, source URL/hash and script-to-file mapping. The executable source is split into files; the snapshot is an audit reference.
- `preview/desk-lamp.html`: the original lamp interface using the SVG renderer. Version 1 JSON remains readable through the scene loader.

See [Metric placement](docs/metric-placement.md) for calibration assumptions, dimensions, reversible coordinate helpers and the original assembly placements. The published player still renders the original drawing coordinates; display zoom never changes the metric data.

## Rendering and credits

The players use SVG painter sorting; they do not provide WebGL depth testing, general intersection handling or physics. The lamp switch changes bulb/shade appearance. The room's drawn light pools, rain and mechanisms are illustrative.

Imported Colorfigures code is MIT by April Zhu, based on ISO-GLOW and Tolga Cohce's iso-figure. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the upstream notice. The original metric lamp geometry remains CC0-1.0; repository code is MIT.

### Kitchen rituals · 2026-10-23

[Open the kitchen set](preview/kitchen.html): ten original metric props in sage, wood and cream, with independent functional states. Includes cutting board, serving tray, butter dish, bread box, salt cellar, oil cruet, utensil crock, napkin holder, kitchen scale and pepper mill. All dimensions are estimates; source geometry stays at scale `[1,1,1]`. Select **Inspect selected** for four-side inspection, or **Whole set** for shared placement. Sources and SVG thumbnails are catalogued under `assets/kitchen-*/`; [batch verification](docs/kitchen-2026-10-23.md) records scope and limits.

### Mending afternoon · 2026-10-25 KST

[Open the sewing set](preview/sewing.html): thread spool, pincushion, scissors, thimble, seam ripper, retractable tape measure, needle case, sewing box, embroidery hoop and travel iron. Ten distinct original metric SVG props, with independent discrete states and saved mixed scenes. [Production record and visual evidence](docs/sewing-2026-10-25.md). These are projected 3D-coordinate SVG drawings, not delivered GLB meshes.

### Quiet morning · 2026-10-26 KST

[Open the bathroom set](preview/bathroom.html): slatted vanity riser, draining soap dish, pump dispenser, toothbrush tumbler, manual toothbrush, toothpaste tube, tissue box, cotton pad jar, wide tooth comb and hand mirror. Ten original metric SVG props with removable covers/contents, independent duplicate states, and saved arrangements. Dimensions are estimates at scale `[1,1,1]`. [Verification and visual evidence](docs/bathroom-2026-10-26.md).

### Paperwork afternoon · 2026-10-27 KST

[Open the stationery set](preview/stationery.html): desktop letter tray, stapler, two hole punch, tape dispenser, pencil sharpener, drawing pencil, twenty centimetre ruler, paper wrapped eraser, steel bookend and desktop waste bin. Ten distinct metric SVG props in sage, wood and cream, with independent removable-part states and saved arrangements. Dimensions are estimates, scale remains `[1,1,1]`. [Verification and visual evidence](docs/stationery-2026-10-27.md).

### Utility cupboard · 2026-10-27 19:00 UTC

[Open the cleaning and laundry set](preview/cleaning.html): lidded bucket, dustpan, hand brush, trigger spray bottle, scouring sponge, window squeegee, lint roller, slatted laundry basket, wooden clothespin and washboard. Ten original metric SVG props with removable components, independent states and saved arrangements. Dimensions are estimates; scale stays `[1,1,1]`. [Verification and visual evidence](docs/cleaning-2026-10-27.md).

### Windowsill tending · 2026-10-28 19:00 UTC

[Open the indoor gardening set](preview/gardening.html): watering can, trowel, three tine cultivator, seed dibber, six cell seedling tray, plant label, pruning shears, potting sieve, analog moisture meter and rolling plant caddy. Ten distinct original metric props with removable components and independent saved states. Estimated dimensions, Y-up, contact-centered origins and scale `[1,1,1]`. [Verification, dimensions and visual evidence](docs/gardening-2026-10-28.md).

### Tabletop evening · 2026-10-29 19:00 UTC

[Open the tabletop set](preview/games.html): pipped die, double-six domino, chess rook, draughts stack, felt-lined dice cup, letter tile rack, dealing shoe, sand timer, scoring peg board and lidded game box. Ten original metric SVG props with independent removable parts and saved arrangements. All dimensions are estimates at scale `[1,1,1]`. [Verification and visual evidence](docs/games-2026-10-29.md).

### Baking afternoon · 2026-10-31 04:00 KST

[Open the baking set](preview/baking.html): handled rolling pin, balloon whisk, tablespoon measure, graduated measuring jug, wide mouth funnel, silicone pastry brush, bench scraper, biscuit cutter, six cup muffin tin and raised cooling rack. Ten original metric SVG props with independent removable components and saved arrangements. Estimated dimensions, Y-up and scale `[1,1,1]`. [Verification and visual evidence](docs/baking-2026-10-31.md).

### Tea and coffee corner · 2026-10-31 19:00 UTC

[Open the beverage set](preview/beverage.html): teapot, pour over dripper, paper filter holder, French press, hand grinder, espresso tamper, knock box, basket tea infuser, loose leaf tea tin and coaster rack. Ten original metric SVG props with independent removable components and saved arrangements. Estimated dimensions, Y-up and scale `[1,1,1]`. [Verification and visual evidence](docs/beverage-2026-10-31.md).

### Home movement corner · 2026-11-01 19:00 UTC

[Open the fitness set](preview/fitness.html): rolled yoga mat, cork yoga block, adjustable dumbbell, kettlebell, push up bar, abdominal wheel, hollow foam roller, wooden massage tool, balance board and stretching strap. Ten distinct original metric SVG props with removable parts, independent states and saved arrangements. Estimated dimensions, Y-up and scale `[1,1,1]`. [Verification and visual evidence](docs/fitness-2026-11-01.md).

### Document & copy station · 2026-11-02 19:00 UTC

[Open the furnished office](preview/office.html): printer credenza, multifunction printer, two-tier paper cart, archive shelving and standing sorting table. Five new anchors plus five reused objects, all at shared metre scale. Discrete drawer travel and before/after paper transfer; three static furniture objects. [Production record, limitations and visual evidence](docs/office-2026-11-02.md).

### Café service interior · 2026-11-03

[Open the café set](preview/cafe.html): service counter, hinged-door refrigerator, espresso machine, pastry display, round café table, dining chair, menu board, two-stream waste station, queue guide and cabinet sink. Ten new independent anchors and five reused beverage objects, all at shared metre scale. Three discrete operation illustrations and seven static objects. [Production record, limitations and visual evidence](docs/cafe-2026-11-03.md).

### Living and waiting lounge · 2026-11-05

[Open the lounge](preview/living.html): sofa, reclining chair, low coffee table, storage ottoman, media console, floor lamp, television, folding screen, coat stand and nesting side-table pair. Ten authored sources, four reused props, seven discrete operating objects and three justified fixed furniture objects. [Production record and limits](docs/living-2026-11-05.md).

### Sanitary suite · 2026-11-06

[Open the sanitary suite](preview/sanitary.html): toilet, wide vanity, sliding shower enclosure, bathtub, floor bidet, mirrored cabinet, towel warmer, shower seat, anchored grab rail and pedestal hand dryer. Ten new sources, four reused hygiene props, eight discrete operating objects and two justified fixed structures. Water, heat and airflow are illustrative; no physical plumbing or safety certification. [Production record and visual evidence](docs/sanitary-2026-11-06.md).

### Guest bedroom and luggage · 2026-11-07

[Open the bedroom](preview/bedroom.html): double bed assembly, bedside cabinet, hanging wardrobe, garment chest, dressing desk, tilting full-length mirror, luggage rack, cabin suitcase, pedestal fan and air purifier. Ten new sources (four medium / six large), five reused objects, eight independently operating sources and two justified fixed assemblies. Discrete drawer/hinge/handle/head poses and symbolic airflow; no reflection, air-quality physics or attached-child movement. [Production record and visual evidence](docs/bedroom-2026-11-07.md).

### Bakery production and wash-up · 2026-11-08

[Open the bakery set](preview/bakery.html): deck oven, dishwasher, planetary mixer, dough sheeter, proofing cabinet, bread slicer, tray rack, bulk ingredient bin, chest freezer and dough divider. Nine discrete loading/processing interactions, one fixed rack, five reused sources. 1 unit = 1 m, scale one, estimated dimensions. [Verification, limits and visual evidence](docs/bakery-2026-11-08.md).

### Office work and collaboration · 2026-11-09

[Open the workplace](preview/workplace.html): sit-stand desk, adjustable task chair, terminal assembly, tower, reversible whiteboard, locker bank, paper shredder, bottle dispenser, meeting table and flat-file cabinet. Nine discrete operations and one fixed source. Five support bindings follow translation/yaw/worktop height, preserve saved relations and allow detach; existing scenes keep independent placement. [Source dimensions, limitations and verification](docs/workplace-2026-11-09.md).

### Neighborhood movement room · 2026-11-14

[Open the wellness set](preview/wellness.html): reclining treatment couch, adjustable gait bars, training stairs, wheelchair, walking frame, stationary cycle, shoulder wheel, overbed table, stadiometer and transfer hoist. Ten original metric sources with 22 reachable poses, plus seven reused sources. The independent small-object share falls from 53.1% to 50.5%. [Production and verification](docs/wellness-2026-11-14.md). SVG projection of metre-based primitive geometry; no delivered GLB or clinical/physical simulation.

### Neighborhood cycle repair · 2026-11-15

[Open the repair room](preview/repair.html): city bicycle, service clamp stand, wheel truing stand, floor pump, bench vise, drill press, air compressor, shop vacuum, parts washer, installed tool panel and low mechanic stool. Eleven metric sources with 26 reachable states, plus six reused instances. Source geometry, thumbnails, estimate metadata and [verification](docs/repair-2026-11-15.md) are preserved. SVG projection with discrete actions; no GLB export, physical cutting, pressure, fluid or drivetrain simulation.

### Shared music practice room · 2026-11-16

[Open the music set](preview/music.html): upright piano, compact four-drum kit, vibraphone, harp, cello/cradle, guitar/cradle, combo amplifier, boom microphone stand, conductor stand and metronome. Ten original metric SVG sources (eight large, one medium, one small), five reused sources. Key, pedal/beater, damper, gain/power, boom, tray and pendulum endpoints; three static acoustic instruments. All dimensions estimated; camera-only fitting at unit scale. [Production record and visual evidence](docs/music-2026-11-16.md).

### Shared-building service lobby · 2026-11-18 04:00 KST

[Open the lobby](preview/lobby.html): mail bank, parcel deposit pedestal, folding-toe hand truck, call intercom, visitor badge kiosk, umbrella drip rack, three-arm turnstile and twin-brush shoe machine. Eight original sources, four reused objects, 19 reachable poses. Estimated metre dimensions, scale one and camera-only fitting. [Production, limits and verification](docs/lobby-2026-11-17.md).

### Building service plant · 2026-11-19 04:00 KST

[Open the service plant](preview/plant.html): air handler, hot-water cylinder, twin booster skid, expansion vessel, softener, wall distribution panel, duct damper, plate exchanger, condensate lift station and cable ladder. Ten original sources, five reused sources/six instances, 23 reachable equipment poses. Estimated metre dimensions, scale one, two wall mounts and two worktop attachments. [Production and verification](docs/plant-2026-11-18.md).

### Textile making studio · 2026-11-22 04:00 KST

[Open the textile studio](preview/textile.html): lockstitch machine, overlocker, floor loom, adjustable torso, roll rack, pedestal press, upright steamer, cloth cutter, bobbin winder and tilting quilt frame. Ten original sources, six reused sources/seven instances, 21 reachable poses. Seven attachments follow three worktops, including desk height changes. Estimated metres, unit scale, camera-only fitting. [Production and verification](docs/textile-2026-11-21.md).

### Everyday cooking station · 2026-11-23 04:00 KST

[Open the cooking station](preview/cooking.html): four-zone open-base range, wall extractor, hinged rice cooker, microwave, inspection-cutaway processor and lift-carriage toaster. Six original metric sources, eleven reused sources, fifteen reachable states. Seven support bindings and a wall mount; microwave feet rest independently on the island with checked open-door overhang. Estimated metres, unit scale and camera-only fitting. [Production, shortfall and verification](docs/cooking-2026-11-22.md).

### Companion-animal care room · 2026-11-24 04:00 KST

[Open the care room](preview/petcare.html): lifting grooming table, sliding-entry wash tub, rail kennel, cat tree, exercise wheel, raking litter tray, metered feeder, travel carrier, hose blower and folding ramp. Ten original sources, six reused sources, 22 reachable states. Four support relations include a height-following bucket and basket inside a braked cart. Combined UI sequences exercise machine guards, moved/yawed hosts, deck height, independent duplication, detach and exact save/restore. Estimated metres, unit scale and camera-only framing. [Production and verification](docs/petcare-2026-11-23.md).

### Hair and nail service studio · 2026-11-25 04:00 KST

[Open the studio](preview/salon.html): lifting/swiveling styling chair, reclining backwash, adjustable hood dryer, downdraft manicure table, towel cabinet and pull-tray nail hood. Six original sources, nine reused sources, 19 reachable poses and five support relations. Combined controls verify moved/yawed hosts, operating interlocks, cart brake, independent copies, detachment and exact save/restore. Estimated metres, unit scale, camera-only framing. [Production, shortfall and verification](docs/salon-2026-11-24.md).


### Community game lounge · 2026-11-29 04:00 KST

[Open the lounge](preview/recreation.html): billiard table, table football, half-fold table tennis, upright arcade, pinball and shuffleboard. Six new large sources, six reused sources and 13 reachable poses. Occupied folding-surface rejection, translated/yawed supports, powered endpoints, independent copies and exact save/restore are tested through the actual preview. [Production, shortfall and verification](docs/recreation-2026-11-28.md).


### Family care room · 2026-11-30 04:00 KST

[Open the family set](preview/family.html): fixed crib, changing station, high chair, stroller, play enclosure, nursing glider, bottle warmer and pedal diaper pail. Eight independent estimated metric sources, nineteen poses, five support relations and five reused wall panels. Guarded tray, gate, cover and brake states persist with independently editable duplicates. [Production and browser verification](docs/family-2026-11-29.md). No occupants, actual heating/feeding, safety certification or physical simulation.


### Shared dining service · 2026-12-01 04:00 KST

[Open the dining set](preview/dining.html): twin-well buffet counter, plate elevator, beverage urn, tray return station and split-lid soup kettle. Five independent metric equipment sources fill service and return roles; existing counter, table, chairs, menu, trays, cup, napkins and wall panels complete the room. Six support bindings, guarded actions and independent duplicates preserve exact arrangements. [Production and browser QA](docs/dining-2026-11-30.md). Dimensions are fictional estimates; no food, fluid, heat or spring-force simulation.


### Reading and reference room · 2026-12-02 04:00 KST

[Open the reading set](preview/reading.html): privacy carrel, double-sided book trolley, overhead capture station, microfilm reader, pull-out periodical display and tilting large-document stand. Six independent sources with seven support relations reuse existing work/storage furniture, seats, lamp and stationery. Guarded capture/film actions, occupied-deck tilt refusal and detached independent copies retain exact scene state. [Production and browser QA](docs/reading-2026-12-01.md). No OCR, actual capture, document files, continuous mechanics or physical simulation.

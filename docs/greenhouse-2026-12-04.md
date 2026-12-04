# Indoor plant workroom — 2026-12-05 04:00 KST

UTC file date 2026-12-04. Exactly one daily cycle, based on `19c683ad110c6b6cf4db2bc53c9b3436b45c339e`. Initial tree clean, no open PRs, one worktree; upstream PR #6 smoke implementation preserved. No deployment or additional cycle.

## Selection and delivered sources

The [full inventory](catalog-inventory-2026-12-04.md), [audit](greenhouse-catalog-audit.json) and 35 prior batch overviews identified ten small gardening objects without medium/large horticultural anchors. Recent dressing, dispatch, reading, communal dining and family-care sets serve different roles. Building-services plant equipment is not a propagation or potting room. [Pre-production brief](greenhouse-brief-2026-12-04.md).

| Source | Estimated envelope X/Y/Z, m | Supported behavior |
| --- | --- | --- |
| greenhouse-bench | 1.4 / .98 / .7 | Retained sieve slides along tracks; stable work pad and lower deck |
| greenhouse-propagator | 1.1 / 1.356913991 / .728978346 | Rear-hinged cover opens above seed bed |
| greenhouse-light | 1.2 / 1.6525 / .65 | Independent fixture height and indicator on/off |
| greenhouse-irrigator | .76 / .8025 / .56 | Prime before flow; stop flow before releasing prime |
| greenhouse-mixer | 1.27 / .9825 / .54 | Close hatch before indexed crank; return crank before opening |
| greenhouse-plant | .852678408 / 1.53399043 / .827787518 | Static broadleaf specimen, independently placed and duplicated |

Six accepted independent originals: 0 small, 1 medium, 5 large; total **320 independent / 339 registrations**. The other 19 records are 18 original compound groups and one original room. Four below the ten-object minimum target to avoid generic shelves/carts and small tool duplication. Internal leaves, drum parts, lamps and catch tray are not separate assets. The mixer envelope includes open-hatch clearance beyond its nominal drum body.

Source geometry, actions and preview remain separate. Every source has estimated (not measured) metre dimensions, unit default scale, centered support-contact origin, Y-up axes, bounds/footprints, support heights and polygons, named parts/pivots and legal states. Framing uses only the camera. Source JSON plus thumbnail SVG are in each corresponding assets directory. These are SVG-projected coordinate assets, not mesh/GLB deliveries.

## Mixed scene and repeatable verification

[SVG entry point](../preview/greenhouse.html), [assembly](../assets/greenhouse-interior/assembly.json), [representative PNG](screenshots/greenhouse-2026-12-04/representative-interior.png), [operating PNG](screenshots/greenhouse-2026-12-04/interior-operating.png).

Seventeen placements contain six new sources and eleven reused instances from eight source IDs: gardening pot caddy, sieve, seed tray (twice), watering can, moisture meter, trowel, mechanic stool and architecture wall (three times). Seven bindings place children at .26, .366, .49, .92, .92, .08 and .26 m. The sieve is nested on the caddy on the potting bench. Rear walls deliberately occlude objects from outside; this is a cutaway, not a complete enclosed building.

The browser checker drives the visible batch controls: captures every one of fifteen poses from four angles; refuses unprimed flow, unsafe release, open-hatch cranking, indexed hatch opening and removal of the occupied caddy mat. It edits the light position before changing its power to detect stale UI state. It duplicates all seventeen instances independently, then moves/yaws hosts 1–3, combines all last legal machine states and checks support heights before exact storage/restoration. A stored caddy with offset 10 must be rejected without mutating the scene. After valid restoration, detach the nested sieve, ground it, remove the now-unoccupied mat and move the bench: caddy follows, detached sieve stays. A copied drum can reset/open without changing its source. Save and restore again. Mobile checks cover focus, orbit, action and zoom.

Counterexamples are executable assertions rather than happy-path screenshots: allowing a caddy mat to disappear would leave its child unsupported; accepting offset 10 would let a restored child float beyond its host; a shared duplicate state would change the original drum. The browser and unit checks reject these cases. Endpoint clearance, actual support-face corners and structural connectivity are checked for legal poses. Tracks, drum bearings, axle and hatch linkage were corrected after connectivity checks; crank and ribs now share the same indexed angle, and the drip stream meets its receiver.

## Room tags and generation

All six appear under `greenhouse`; bench, irrigator and mixer also under `workshop`; only the plant also under `living`, `office`, `cafe`; none under `bedroom`. The existing `/preview/interior.html` add-list is tested for all six filters and an actual selected unit-scale bench addition: [receipt](greenhouse-interior-result.json), [addition PNG](screenshots/greenhouse-2026-12-04/interior-added-bench.png). An isolated source copy is intentionally retagged and regenerated to verify saved hints survive: [regeneration receipt](greenhouse-regeneration-result.json). Production hints remain appropriate registered keys.

## Commands and evidence

Final results: **294/294 tests**, including nine new greenhouse tests; catalogue validation **339 records**; both builds passed. Browser **16 checks**, **60 individual four-angle captures**, nine alternate-pose pixel comparisons, zero browser errors; room **4 views**; interior room hints **7 checks**; upstream smoke **2 checks / 1 capture**. Isolated regeneration passed and fifteen built source/preview/runtime files match their inputs byte-for-byte.

```sh
node scripts/batches/greenhouse-2026-12-04.mjs
node scripts/greenhouse-scene.mjs
node scripts/greenhouse-check.mjs
python3 scripts/greenhouse-inventory.py
python3 scripts/greenhouse-regeneration-check.py
npm run validate
npm test
npm run build
npm run build-interior
python3 scripts/greenhouse-browser-check.py
python3 scripts/greenhouse-room-check.py
python3 scripts/greenhouse-interior-check.py
python3 scripts/greenhouse-smoke-check.py
python3 scripts/greenhouse-final-check.py
```

[Final verification](greenhouse-verification.json), [full test log](greenhouse-tests.txt), [geometry validation](greenhouse-validation-result.json), [batch browser receipt](greenhouse-browser-result.json), [four-view room receipt](greenhouse-room-result.json), [smoke receipt](greenhouse-smoke-result.json). Screenshot directory retains individual four-angle captures, pose contact sheets, room angles, combined restoration and mobile evidence.

The original smoke command initially could not find Playwright's bundled Chromium. The reproducible wrapper selects the already-installed system Chromium with headless SwiftShader, executes the unchanged upstream script with `--smoke`, and records its two checks/one capture. No browser install or permission change was needed. This verifies the local built first screen only, not a public site, all seeds, GPU platforms or the upstream full (non-smoke) browser suite. Separate room-filter checks use the existing interior WebGL renderer; batch previews remain SVG.

## Limits

Dimensions are fictional estimates, not manufacturing measurements. Opaque propagation glazing is deliberate; no transparency, heat/humidity, growth, illumination spectrum, water/soil simulation, dosing or cross-asset watering is implemented. The drum has discrete indexed endpoints, not continuous mixing. The plant is a static stylized specimen, not a botanical species model. Clearance checks cover authored endpoints, not arbitrary swept motion, loads or safety certification. Supports use established guarded attachment behavior, not unrestricted attachment editing. No separate game prototype, laboratory modification, publication or deployment is included.

# Dressing and cloakroom — 2026-12-04 04:00 KST

One cycle only; UTC file date 2026-12-03. Clean fetched main `aac88be4a4ded7fc38fbcc61a4d3ca6c4ee73bf1`, one worktree and no open PRs. Read current AGENTS, README, production policy, asset spec, balance and room registry. Reconciled all 327 previous identities, source dimensions, states and roles; inspected 34 batch overviews, original room and recent packing/reading/dining scenes. [Brief](cloakroom-brief-2026-12-03.md).

## Selection and source contract

Six original configurations supply missing dressing access and care functions. The tilt-out bins differ from drawer cupboards; the lowering rail provides reachable hanging access beyond the existing fixed wardrobe; the carousel moves a wide hanging cross rather than repeating a static coat stand. Inverted boot nozzles differ from shoe-polishing brushes, and upright crease clamping differs from the flat steam press. The fitting fixture surrounds an existing bench and opens two retained screen banks. Generic benches, mirrors, lockers, umbrellas, hangers and tiny garments do not inflate the count. **Six accepted candidates rather than ten filler objects**, four below target.

| Source | Estimated X × Y × Z envelope (m) | Operation | Registered rooms |
| --- | --- | --- | --- |
| [Shoe cabinet](../assets/cloakroom-cabinet/asset.json) | .80 × 1.15 × .610088 | Two independent bins pivot .62 rad with trays and handles | bedroom, lobby |
| [Pull-down rail](../assets/cloakroom-rail/asset.json) | 1.12 × 1.9525 × .702 | Rigid arms and rail lower 90°; vertical pull handle follows | bedroom, shop |
| [Garment carousel](../assets/cloakroom-carousel/asset.json) | 1.16 × 1.7925 × .86 | Unequal radial hanging arms rotate together 45° | bedroom, shop |
| [Boot dryer](../assets/cloakroom-dryer/asset.json) | .66 × .895 × .44 | Power plus guarded visible fan indexing, four inverted nozzles | laundry, lobby |
| [Trouser press](../assets/cloakroom-press/asset.json) | .58 × 1.16 × .588331 | Retained plate closes before heat indication; turn heat off before opening | bedroom, laundry |
| [Fitting cubicle](../assets/cloakroom-cubicle/asset.json) | 1.40 × 2.10 × 1.30 | Two retained pleated screen banks slide/compress sideways | shop, fitness |

Six sources and sixteen reachable poses. All dimensions are fictional estimates, not measurements or manufacturer specifications. Metres, Y-up, XZ contact, +Z front and `[1,1,1]` default scale. Contact-centred origins, all-endpoint bounds, conservative footprints, support polygons/heights, part IDs/pivots/axes and motion/state metadata are preserved in JSON. No per-object rescaling; overview camera distance 11.5 m; four-room inspection uses 14 m to keep the rear-wall endpoints in frame. Geometry, model behavior and preview remain separate. Shared model/renderer/UI and earlier sources were not changed. Batch rendering is SVG projection; the existing interior page retains its own WebGL renderer. No GLB export.

Room hints use existing registry keys. The batch generator preserves the existing `interior` object. An isolated regeneration test changes the cabinet to bedroom-only and proves that rerunning keeps that choice without modifying production sources.

## Mixed arrangement and fixes

[Assembly](../assets/cloakroom-interior/assembly.json) contains **17 placements: six new plus eleven reused instances from nine IDs**. Existing changing bench sits inside the fitting fixture. Mirror, suitcase and umbrella rack complete changing/arrival roles. Three architecture walls form the rear cutaway. Tissue box and lint roller sit on the cabinet; a serving tray holds the hand brush on the rail frame's low deck.

Four bindings: tissues and roller at 1.15 m; tray at .20 m; nested brush on its liner at .208 m with local yaw 90°. The latter exercises a two-level parent chain. Cabinet-top supports remain horizontal when either bin opens. Lowering the hanging rail leaves the shoe deck unchanged. An occupied liner cannot disappear: the transaction refuses without losing the previous scene. Detached copies have no shared binding or state.

Strict checks exposed missing cabinet/press hinges and a dryer supply-neck gap. Actual joining geometry was added before acceptance. Final endpoint bounds, actual support corners and structural connectedness pass. Every mixed endpoint pair is checked; only documented unavailable support/bottom-contact states of the occupied reused tray/brush are refused. Combined transformed supports and active endpoints clear the remaining furniture and walls. This is not continuous swept collision or a general collision solver.

## Actual user-entry-point QA and counterexamples

Build and open `/preview/cloakroom.html`:

1. Reach every new state using buttons, capture four camera directions each, then inspect four full-room views. Opaque walls/screens legitimately hide contents from outside; the open cubicle reveals its reused bench.
2. Reject dryer indexing without power and power-off at an advanced rotor; reject press heat with open plate and opening while heated. Reject removing the occupied tray liner. Each refusal preserves the complete saved scene.
3. Enter cabinet X=-1.95 and directly click its upper-bin button. Both placement and exactly one action must commit; this covers the previous input-blur/button-loss regression.
4. Duplicate all seventeen instances to 34 detached copies, operate copies, retain originals, then reload/Restore exactly. Save includes versions, transforms, state and support identity.
5. Move cabinet and rail X +.05 m, yaw 10°, and activate every new source's final endpoint. Four children retain heights; the brush inherits host yaw plus 90°. Save/reload/Restore exactly.
6. Corrupt saved tissue attachment offset to `[10,0]`: Restore must refuse without partial mutation. Following valid restoration, occupied liner still refuses removal. Detach brush preserving world pose, ground it, remove now-empty liner and move rail: tray follows, brush stays. Duplicate heated press and cool/open only the copy. Second restoration must exactly match.
7. At 390 px inspect overflow, focus, orbit, zoom and rail action. Camera movement must not modify saved placements.
8. At `/preview/interior.html#seed=cloakroom-2026-12-03`, open Add and search `cloakroom-`. Check exact matching subsets under bedroom, lobby, shop, laundry and fitness; kitchen has zero matches. Add a cabinet through the bedroom card and verify a selected new unit-scale instance.

Counterexamples covered: world-position-only saves lose nested support inheritance; a disappearing liner would leave the brush floating; partial load failure would corrupt the valid arrangement; shallow copied machine state would open the original hot press; stripping `interior` on regeneration would remove expected room-filter membership. Invalid cyclic bindings and impossible saved machine states also fail explicitly.

## Reproduction and evidence

```sh
node scripts/batches/cloakroom-2026-12-03.mjs
node scripts/cloakroom-scene.mjs
node scripts/cloakroom-check.mjs
python3 scripts/cloakroom-inventory.py
python3 scripts/cloakroom-regeneration-check.py
node --test tests/cloakroom.test.js
npm run validate
npm test
npm run build
python3 scripts/cloakroom-browser-check.py
python3 scripts/cloakroom-room-check.py
python3 scripts/cloakroom-interior-check.py
# Preserve npm test output as docs/cloakroom-tests.txt, then:
python3 scripts/cloakroom-final-check.py
```

Final verification: **285/285 tests**, including nine cloakroom checks, passed. Catalog validation accepted **333 registrations** and final build passed. Chromium: **16 checks**, **64 four-direction state captures**, **10 alternate-pose pixel comparisons**, no browser errors. Four whole-room directions preserve the scene. Room-tag QA passed seven checks (five positive subsets, kitchen exclusion, cabinet addition). Isolated regeneration preserved existing hints. Visual review covered all four pose sheets, whole-room directions, combined supports, mobile, filter and addition screenshots. Fifteen asset/thumbnail/assembly/preview/runtime files match built bytes. [Full test output](cloakroom-tests.txt).

[Preview source](../preview/cloakroom.html), [source/state metadata](cloakroom-validation-result.json), [browser result](cloakroom-browser-result.json), [four room views](cloakroom-room-result.json), [room-tag UI result](cloakroom-interior-result.json), [regeneration result](cloakroom-regeneration-result.json), [verification hashes](cloakroom-verification.json), [full tests](cloakroom-tests.txt), [inventory](catalog-inventory-2026-12-03.md), [audit](cloakroom-catalog-audit.json).

[Representative PNG](screenshots/cloakroom-2026-12-03/representative-interior.png), [operating PNG](screenshots/cloakroom-2026-12-03/interior-operating.png), [combined supports](screenshots/cloakroom-2026-12-03/combined-state.png), [mobile](screenshots/cloakroom-2026-12-03/set-mobile.png), [rest poses](screenshots/cloakroom-2026-12-03/pose-0-contact-sheet.jpg), [pose 1](screenshots/cloakroom-2026-12-03/pose-1-contact-sheet.jpg), [pose 2](screenshots/cloakroom-2026-12-03/pose-2-contact-sheet.jpg), [pose 3](screenshots/cloakroom-2026-12-03/pose-3-contact-sheet.jpg), [bedroom filter](screenshots/cloakroom-2026-12-03/interior-filter-bedroom.png), [kitchen exclusion](screenshots/cloakroom-2026-12-03/interior-filter-kitchen.png), [added cabinet](screenshots/cloakroom-2026-12-03/interior-added-cabinet.png).

## Counts and limitations

Six new: **0 S / 1 M / 5 L**. **314 independent** (112 S / 60 M / 142 L), plus 18 original compound groups and one original room = **333 registrations** (114 S / 63 M / 156 L). Small share 36.4% → 35.7%. Last ten actual textile–cloakroom batches: 69 (6 S / 19 M / 44 L). Thirty-five batches contribute 313 plus original lamp. H/O/C tags 270/150/314 overlap and do not count furnished rooms. [Updated priorities](catalog-balance.md).

No actual drying, moisture/heat calculation, fabric deformation, garment suspension, certified loads/accessibility, physical spring or bearings, continuous motion, general collision solving, full building enclosure, GLB, SVG shadows or low-end device performance verification. The fitting cubicle is one standalone fixture; its panels are parts, not a new room or extra independent sources. Interior UI checks cover tags and one addition, not the whole unrelated floorplan generator. No deployment, publication/laboratory work, purchases, permission changes or catch-up batch. CI lookup is reported separately after push; absence is not a passing CI run.

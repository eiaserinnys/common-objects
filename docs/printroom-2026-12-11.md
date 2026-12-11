# Office finishing and presentation — 2026-12-12 04:00 KST

One regular cycle; file dates use UTC 2026-12-11. No missed-cycle production. Base `1067ec5b157cb584b30bf781a8eb7319cf2e8ff7`, clean tree, one worktree, no open PRs. [Pre-model brief](printroom-brief-2026-12-11.md), [complete inventory](catalog-inventory-2026-12-11.md), [source audit](printroom-catalog-audit.json). Reviewed preceding 347 source identities, dimensions, room hints and states, 38 set overview images plus original room.

## Selection and accepted sources

Existing printer, credenza, paper cart, archive/sorting furniture, shredder, meeting table and whiteboard cover basic office fixtures. Scanner and atlas stand already provide capture and tilted reading. The remaining workflow gaps selected here are sheet folding, lamination and presentation setup. Four new configurations, all large by union endpoint bounds; six below the minimum target of ten because generic carts/cabinets/stationery would duplicate current roles. Four accepted sources bring totals to **332 independent / 351 registrations**, retaining 18 original compound groups and one original room separately. No assembly or internal media sample counted as another source.

| Source | Estimated union W × H × D (m) | Operation and support |
| --- | --- | --- |
| [Paper folding machine](../assets/printroom-folder/asset.json) | .80 × 1.598 × 1.19 | Retained hinged guard; flat input becomes folded output only after closing guard; reset before opening |
| [Presentation lectern](../assets/printroom-lectern/asset.json) | .70 × 1.195 × .55 | Notes top .95 / 1.15 m with attached contents; fixed shelf .4125 m |
| [Wide roll laminator](../assets/printroom-laminator/asset.json) | .9525 × 1.19 × .86 | Lower pressure roller; advance labelled sample .57 m to output with film margins; reset before raising |
| [Pull-up projection screen](../assets/printroom-screen/asset.json) | 1.85 × 2.035 × .55 | Retained rear mast and top rail extend screen from .75 to 2.0 m; partial panel remains when retracted |

Original fictional proportions, not measured manufacturer specifications. All sources use metres, Y-up, contact-centred origin, unit default scale, union endpoint bounds/footprint, stable part IDs, axes, explicit state/guards and motion ranges. Fixed-pose parts depict operations, not continuous articulated joints. Camera changes never scale objects. No mesh/GLB export.

## Mixed room and actual entry points

Open `/preview/printroom.html` locally. [Representative PNG](screenshots/printroom-2026-12-11/representative-interior.png), [operating PNG](screenshots/printroom-2026-12-11/interior-operating.png), [assembly](../assets/printroom-interior/assembly.json). Four new plus ten reused instances from eight source IDs: printer on credenza, paper cart, shredder, letter tray with nested ruler, eraser on lectern shelf and three wall instances. Four support relations, fourteen placements. Ruler is turned ninety degrees to fit the actual paper area. Printer is offset -.036 m on its support because its front clearance is asymmetric.

Through the actual UI, reject Fold before closing guard and opening guard with folded output; reject Feed before applying pressure and pressure release with output present. Reject paper removal while ruler is supported by that paper. Edit lectern X then immediately click height: both changes must commit. Inspect ten reachable states from four directions. Duplicate all fourteen objects independently, operate copies and restore 28-instance arrangement exactly.

Combined case: raise and yaw lectern ten degrees, operate both machines and extend screen, verify moving tray at 1.15 m and nested ruler at 1.168 m with inherited yaw plus its own ninety degrees; shelf eraser remains .4125 m and printer .75 m. Save/reload/Restore exactly. Corrupt the saved tray offset to `[10,0]`: Restore must refuse without changing the valid scene. Detach ruler preserving world pose, ground it, remove now-unoccupied paper, move lectern, verify tray follows and ruler stays. Duplicate active laminator, reset/release only copy, then restore exactly again. These are counterexamples to a visual-only support or shallow-copy implementation.

Tests check every inter-object endpoint part-bound pair, actual surfaces beneath all support polygon corners, base-to-part connectivity, legal/illegal actions, invalid saved states, overflow/cycles, rotated combined scene and direct output-sample contact. Initial failures found unsupported feed tables and a screen mast/rail gap; added retained brackets and connecting rail. Eraser was moved off the lectern column and tray inset to clear the front lip under rotated conservative bounds. No old source geometry changed.

## Room hints and regeneration

All four appear in `office`; folder/laminator in `workshop`; lectern/screen in `study`; none in `bedroom`. `/preview/interior.html` verifies these filters and adds the unit-scale lectern through the normal add list. [Room receipt](printroom-interior-result.json), [addition PNG](screenshots/printroom-2026-12-11/interior-added-lectern.png). Isolated generator rerun preserves an edited `interior.rooms` list without changing production hints: [receipt](printroom-regeneration-result.json).

## Reproducible checks

```sh
node scripts/batches/printroom-2026-12-11.mjs
node scripts/printroom-scene.mjs
node scripts/printroom-check.mjs
python3 scripts/printroom-inventory.py
python3 scripts/printroom-regeneration-check.py
npm run validate
npm test
npm run build
npm run build-interior
python3 scripts/printroom-browser-check.py
python3 scripts/printroom-room-check.py
python3 scripts/printroom-interior-check.py
python3 scripts/printroom-smoke-check.py
python3 scripts/printroom-visual-check.py
python3 scripts/printroom-final-check.py
```

[Final verification](printroom-verification.json), [full test log](printroom-tests.txt), [geometry/state receipt](printroom-validation-result.json), [browser](printroom-browser-result.json), [room](printroom-room-result.json), [visual differences](printroom-visual-result.json), [unchanged upstream smoke](printroom-smoke-result.json). Local built routes only; installed Chromium with SwiftShader for the existing interior WebGL consumer, SVG for this batch preview. No external publication.

Final results: **321 tests passed, zero failed**, including nine new tests. Catalog validation passed 351 entries; both builds passed (interior bundle: 332 assets). Browser: 14 checks / 40 individual captures / ten legal poses; all eight distinct pose pairs differ in retained views. Four room views, five room-filter/addition checks, two unchanged-upstream smoke checks, and 390px narrow-screen operation passed. Eleven source/build files match byte-for-byte; all 347 prior source files and their audited identity/dimension/state/room records remain unchanged.

## Limits

No actual folding mechanics, arbitrary paper/content processing, motor timing, heat, adhesion, projector/optical output, fabric physics, load/ergonomic rating or machine safety certification. Internal sample representations switch between authored endpoints; they are not independent media. No continuous swept collision or physical support solver. Half-height exposed screen at retracted endpoint is intentional; no fully enclosed rolled state. Four-sided views include natural occlusion; room is a cutaway, not a certified circulation plan. Local Chromium desktop and narrow-screen scope only; other engines/devices, the full upstream non-smoke suite and a public deployment are not verified.

# High-poly track

High-resolution meshes for the same objects as the low-poly track. Everything outside `high-poly/` is the low-poly track; see the root [README](../README.md).

## Current state

Structure and documentation only. There are no meshes, textures, `.blend` files, previews, viewer or deployment here yet.

## Separation

- `high-poly/` is not part of `assets/catalog.json`, the interior bundle, `npm run build`, Pages or the scheduled interior republish.
- If a high-poly scheduled production cycle is added, it runs separately from low-poly production and the interior republish and commits only inside `high-poly/`.
- Do not mix low-poly path changes and high-poly changes in the same commit.

## Linking

A high-poly entry can reference a low-poly asset id through `lowPolyId` (see [ARTIFACTS.md](ARTIFACTS.md)). The reference is one-way only: nothing on the low-poly side points to or lists `high-poly/`.

## Repository facts

- A commit on `main` that changes only `high-poly/` still makes the next scheduled interior republish rebuild and upload the bundle. The new bundle differs only in `build.json` `commit` and `builtAt`.
- `npm test` runs `node --test`, which discovers test files across the whole repository. Do not put discoverable files such as `*.test.mjs` inside `high-poly/`.

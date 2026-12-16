# High-poly artifacts

One object lives in `high-poly/objects/<id>/` with `object.json` and, when needed, `notes.md`.

The `<id>` uses the same pattern as low-poly asset ids, `^[a-z][a-z0-9-]*$`, and is unique within `high-poly/`.

## object.json

- `schemaVersion`: integer, currently `1`.
- `id`: object id, matching the folder name.
- `name`: human-readable object name.
- `lowPolyId` (optional): id of the matching low-poly `asset.json`; it must exist in `assets/catalog.json` when written.
- `units`: `"m"`, meaning 1 unit = 1 metre, Y-up, XZ ground and contact-center origin, the same convention as low-poly assets.
- `dimensions`: object with `size` (`[width, height, depth]` in metres) and `basis` (how the dimensions were obtained, including the basis of an estimate when estimated).
- `sources`: list of objects with `role` (what the file is, such as `source`), `file` (file name), `bytes` (file size), `sha256` (file digest) and `location` (where the binary is stored outside this repository).
- `license`: license of the object's sources.
- `status`: one of `planned`, `modelled`, `reviewed`.

```json
{
  "schemaVersion": 1,
  "id": "study-lamp",
  "name": "Study lamp",
  "lowPolyId": "desk-lamp",
  "units": "m",
  "dimensions": {
    "size": [0.24, 0.48, 0.26],
    "basis": "estimated from the low-poly desk-lamp dimensions"
  },
  "sources": [
    {
      "role": "source",
      "file": "study-lamp-v1.blend",
      "bytes": 4823040,
      "sha256": "<sha256 of the file>",
      "location": "<approved storage location>"
    }
  ],
  "license": "CC0-1.0",
  "status": "planned"
}
```

## Storage and checks

This is a public repository. Until a storage location is approved, do not commit `.blend` files, textures, mesh exports or images; `high-poly/.gitignore` blocks those extensions.

There are no automated checks yet. If checks are added, keep them inside `high-poly/` and do not hook them into low-poly npm scripts.

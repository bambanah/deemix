# deemix

## 3.14.2

### Patch Changes

- Updated dependencies [9b873d2]
  - deezer-sdk@1.10.3

## 3.14.1

### Patch Changes

- 5840455: Write the m3u8 file into the album folder when every track of the album was already downloaded. The album folder was only recorded after the already-downloaded check, so a fully skipped album fell back to the download root and left a playlist file there whose entries are relative to the album folder and resolve to nothing.

## 3.14.0

### Minor Changes

- 7dcc3b6: Add a Nix flake for reproducible builds of the webui server and cli. `nix build .#webui` / `.#cli`, `nix run .#webui`, and `nix develop` for a dev shell.
- e801e18: Add login file handling

## 3.13.7

### Patch Changes

- Updated dependencies [ddedcf2]
  - deezer-sdk@1.10.2

## 3.13.6

### Patch Changes

- 87b5dad: Improve Spotify public playlist fallback reliability and fix playlist post-processing completion.
  - Expand public playlist fallback by merging track IDs from Spotify's embed page when standard page data is truncated.
  - Ensure collection post-download tasks continue when one track entry is missing, so playlist files (`.m3u8`) are still created.

- 8622f04: Add a fallback for Spotify public playlists that return 404 from the playlist API by parsing track IDs from the public playlist page and resolving tracks individually.

  This also improves Spotify playlist link parsing and error code extraction from SDK error messages.

## 3.13.5

### Patch Changes

- Updated dependencies [9388fd1]
  - deezer-sdk@1.10.1

## 3.13.4

### Patch Changes

- fdd11fd: Fix typo and automatically correct invalid ISRC IDs

## 3.13.3

### Patch Changes

- 3c3999d: Fix typing issue preventing some tags from being written

## 3.13.2

### Patch Changes

- 059678b: Fix itunes compilation flag not saving correctly
- 5fc671e: Fix "keep both" download option adding number to first song

## 3.13.1

### Patch Changes

- d4015d3: Fix title casing not being applied correctly

## 3.13.0

### Minor Changes

- ec74308: Fix name generation for %playlist% replacement

## 3.12.2

### Patch Changes

- Updated dependencies [9ea682c]
  - deezer-sdk@1.10.0

## 3.12.1

### Patch Changes

- Updated dependencies [5f610aa]
  - deezer-sdk@1.9.0

## 3.12.0

### Minor Changes

- 891f179: Fix blowfish library causing downloaded tracks to have inconsistent playback speed

### Patch Changes

- 6d90884: Set album and file extension before generating filename

## 3.11.2

### Patch Changes

- Updated dependencies [c464740]
  - deezer-sdk@1.8.1

## 3.11.1

### Patch Changes

- Updated dependencies [4a38238]
- Updated dependencies [0d08d68]
  - deezer-sdk@1.8.0

## 3.11.0

### Minor Changes

- d6c0175: Ship package as compiled js

### Patch Changes

- ca61198: Include type definitions with bundle
- Updated dependencies [15e03de]
- Updated dependencies [1453cc7]
  - deezer-sdk@1.7.0

## 3.10.0

### Minor Changes

- a2e64c5: Significantly improved typing

### Patch Changes

- Updated dependencies [a2e64c5]
  - deezer-sdk@1.6.0

## 3.9.0

### Minor Changes

- 54f44ca: Significantly faster when tracks already downloaded

### Patch Changes

- Updated dependencies [ad518d0]
  - deezer-sdk@1.5.0

## 3.8.0

### Minor Changes

- 59b9efc: Monorepo Refactor

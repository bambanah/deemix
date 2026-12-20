# deezer-sdk

## 1.10.3

### Patch Changes

- 9b873d2: Fall back to the main account when `changeAccount` gets an index that doesn't match a family account.

## 1.10.2

### Patch Changes

- ddedcf2: Fix crash in `mapGwTrackToDeezer` when Deezer GW API returns tracks without `MEDIA` or `EXPLICIT_TRACK_CONTENT` fields. Added optional chaining to prevent "Cannot read properties of undefined (reading 'HREF')" error when downloading albums.

## 1.10.1

### Patch Changes

- 9388fd1: add missing track preview for favourite tracks

## 1.10.0

### Minor Changes

- 9ea682c: Temporarily disable API caching

## 1.9.0

### Minor Changes

- 5f610aa: Fix caching to allow search pagination to work properly

## 1.8.1

### Patch Changes

- c464740: Replace redis integration with memory cache

## 1.8.0

### Minor Changes

- 4a38238: Use redis to cache Deezer API calls
- 0d08d68: Rename to deezer-sdk

## 1.7.0

### Minor Changes

- 1453cc7: Ship package as compiled js

### Patch Changes

- 15e03de: Include type definitions with bundle

## 1.6.0

### Minor Changes

- a2e64c5: Significantly improved typing

## 1.5.0

### Minor Changes

- ad518d0: Refactor deezer-sdk to typescript

## 1.4.0

### Minor Changes

- 59b9efc: Monorepo Refactor

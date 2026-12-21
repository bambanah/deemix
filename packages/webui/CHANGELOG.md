# deemix-webui

## 5.0.2

### Patch Changes

- 5ade150: Fix 403s behind reverse proxies such as Caddy; allow your proxy's address with `DEEMIX_ALLOWED_HOSTS`.

## 5.0.1

### Patch Changes

- 53ade47: Apply DEEMIX_MUSIC_DIR to the download location on every Docker start
- 308934f: fix(webui): start search tabs from index 0 and fetch them on tab switch

## 5.0.0

### Major Changes

- 9b873d2: Harden the web UI server against cross-origin and LAN requests; it now binds to `127.0.0.1` by default in both the web UI and the GUI. To allow LAN access, set `DEEMIX_HOST=0.0.0.0` or pass `--host 0.0.0.0` (the Docker image already sets `DEEMIX_HOST`). Reverse proxies that rewrite the `Host` header must send `X-Forwarded-Host`, and the post-download command can now only be changed in `config.json`.

### Patch Changes

- 9b74394: Keep custom download location across Docker restarts
- Updated dependencies [9b873d2]
  - deezer-sdk@1.10.3
  - deemix@3.14.2

## 4.8.0

### Minor Changes

- 56fe42c: Support serving the web UI under a base path without any configuration: asset URLs are emitted document-relative and the mount prefix is derived client-side from the document URL, so the app works behind a reverse proxy subfolder and in any other prefix-mounting setup. Serving from the root keeps the previous behavior.

## 4.7.2

### Patch Changes

- Updated dependencies [5840455]
  - deemix@3.14.1

## 4.7.1

### Patch Changes

- f5478e8: Store the selected theme under a dedicated `deemix-selectedTheme` localStorage key instead of the unnamespaced `selectedTheme`, which other applications embedded on the same origin may also occupy - leaving the embedded UI without any theme.

## 4.7.0

### Minor Changes

- a3c71d1: Run deemix in single user mode
- e801e18: Bundle cli with webui docker image
- 7dcc3b6: Add a Nix flake for reproducible builds of the webui server and cli. `nix build .#webui` / `.#cli`, `nix run .#webui`, and `nix develop` for a dev shell.

### Patch Changes

- a3c71d1: Update ARL button from "Force Update" to "Login with"
- Updated dependencies [7dcc3b6]
- Updated dependencies [e801e18]
  - deemix@3.14.0

## 4.6.0

### Minor Changes

- 2c8c5bc: Remove email/password login and make ARL the only login method.

  Deezer blocks the legacy `auth/token` email/password endpoint (HTTP 403), so that login path could never succeed — it only ever surfaced as a generic "Couldn't log in". The email/password form, the `loginEmail` route, and the access-token plumbing have been removed, and ARL login is now shown directly in Settings.

  ARL login is also hardened: surrounding whitespace/newlines are stripped, and a value containing non-hex characters (e.g. a whole cookie row pasted from DevTools) is rejected with a clear "Invalid ARL" message instead of failing silently with an opaque "Cookie failed to parse".

- 508a716: Prevent application crash if some content is not available (geo-restricted, else)

## 4.5.2

### Patch Changes

- Updated dependencies [ddedcf2]
  - deezer-sdk@1.10.2
  - deemix@3.13.7

## 4.5.1

### Patch Changes

- 72b17d0: Fix crash in `/api/newReleases` when Deezer feed contains geo-blocked or unavailable albums. Each album is now fetched with a `.catch()` so unavailable albums are skipped with a warning instead of crashing the process.
- Updated dependencies [87b5dad]
- Updated dependencies [8622f04]
  - deemix@3.13.6

## 4.5.0

### Minor Changes

- 2d3aeb3: Add mobile responsive UI with hamburger menu and download sheet

## 4.4.1

### Patch Changes

- 02cdb0f: fix the update check (#238)
- 43eb13c: missing PreviewControls when hovering over the track cover
- e11cf95: center artist names (favorites tab)
- 8cb72b6: fix missing number of tracks in album during the search (#244)
- Updated dependencies [9388fd1]
  - deezer-sdk@1.10.1
  - deemix@3.13.5

## 4.4.0

### Minor Changes

- a0b3fc8: - Added two env vars for disabling chown on container init for data and music directories: DISABLE_OWNERSHIP_CHECK_MUSIC and DISABLE_OWNERSHIP_CHECK_DATA
  - Using DISABLE_OWNERSHIP_CHECK now disables chown for both directories as expected

### Patch Changes

- 49b7795: - optimize component handling with markRaw in search tabs
  - fix "change country" button on the charts page
  - add space between the buttons on the charts page
  - handle undefined MouseEvent
  - center the preview controls
- Updated dependencies [fdd11fd]
  - deemix@3.13.4

## 4.3.5

### Patch Changes

- 34ce4ff: Fix dockerfile

## 4.3.4

### Patch Changes

- 2470a90: Fix favourites download button always showing 0
- 014f8a4: Update about page to remove outdated or redundant information
- Updated dependencies [3c3999d]
  - deemix@3.13.3

## 4.3.3

### Patch Changes

- fd5103f: Fix executeCommand not being saved
- Updated dependencies [059678b]
- Updated dependencies [5fc671e]
  - deemix@3.13.2

## 4.3.2

### Patch Changes

- 079a2fd: Add hint for spotify username to explain that it's the public username, not the one used to sign in
- Updated dependencies [d4015d3]
  - deemix@3.13.1

## 4.3.1

### Patch Changes

- Updated dependencies [ec74308]
  - deemix@3.13.0

## 4.3.0

### Minor Changes

- a56a2d9: Correctly slim the sidebar when slimSidebar enabled

## 4.2.10

### Patch Changes

- 9da832b: Fix appearance settings not saving

## 4.2.9

### Patch Changes

- Updated dependencies [9ea682c]
  - deezer-sdk@1.10.0
  - deemix@3.12.2

## 4.2.8

### Patch Changes

- 70351dd: Fix settings page to properly save bitrate

## 4.2.7

### Patch Changes

- 5f610aa: Minor fixes to ensure search views load as expected
- Updated dependencies [5f610aa]
  - deezer-sdk@1.9.0
  - deemix@3.12.1

## 4.2.6

### Patch Changes

- Updated dependencies [6d90884]
- Updated dependencies [891f179]
  - deemix@3.12.0

## 4.2.5

### Patch Changes

- a5dc8e6: Build docker image for arm64

## 4.2.4

### Patch Changes

- ba4e572: Fix cancelled item not being visually removed from queue

## 4.2.3

### Patch Changes

- 56d4397: Remove "no update available" toast when logging in
- 2fc213b: Fix item in download list not updating visually until a refresh
- 5aa9f76: Display "retry" icon when hovering over retry button in download list

## 4.2.2

### Patch Changes

- 23f876e: Persist Deezer cache when restarting deemix

## 4.2.1

### Patch Changes

- 061147f: Fix refreshing when not on homepage causing 404

## 4.2.0

### Minor Changes

- 748510a: Docker image now correctly sets permissions and supports additional functionality due to being based on lsio/base

## 4.1.4

### Patch Changes

- 44510fd: Actually fix docker permissions

## 4.1.3

### Patch Changes

- 813225f: Fix docker permissions for downloaded files

## 4.1.2

### Patch Changes

- Updated dependencies [c464740]
  - deezer-sdk@1.8.1
  - deemix@3.11.2

## 4.1.1

### Patch Changes

- 57cf04d: Manual deploy

## 4.1.0

### Minor Changes

- b853925: Increase spotify playlist conversion speed
- 4a38238: Significantly faster Deezer API calls by caching using Redis

### Patch Changes

- 656a309: Fix version numbers not displaying correctly
- Updated dependencies [4a38238]
- Updated dependencies [0d08d68]
  - deezer-sdk@1.8.0
  - deemix@3.11.1

## 4.0.3

### Patch Changes

- b55245e: Fix some links being unstyled
- cb28739: Fix Spotify playlist retry not working

## 4.0.2

### Patch Changes

- Updated dependencies [ca61198]
- Updated dependencies [15e03de]
- Updated dependencies [d6c0175]
- Updated dependencies [1453cc7]
  - deemix@3.11.0
  - deezer-sdk@1.7.0

## 4.0.1

### Patch Changes

- 7615e47: Reduce size of built docker image

## 4.0.0

### Major Changes

- a2e64c5: Complete overhaul to bundle server and webui together

### Patch Changes

- Updated dependencies [a2e64c5]
- Updated dependencies [a2e64c5]
  - deezer-sdk@1.6.0
  - deemix@3.10.0

## 3.11.2

### Patch Changes

- 260b1b0: Correctly display per-route titles

## 3.11.1

### Patch Changes

- a8cc14f: Correctly display favicon and capitalize tab title

## 3.11.0

### Minor Changes

- 87a1468: Docker image now runs server via node instead of bundling using pkg

## 3.10.0

### Minor Changes

- 59b9efc: Monorepo Refactor

### Patch Changes

- 0badb7e: Reduce font size on about page

# deemix-gui

## 0.6.2

### Patch Changes

- Updated dependencies [5ade150]
  - deemix-webui@5.0.2

## 0.6.1

### Patch Changes

- Updated dependencies [53ade47]
- Updated dependencies [308934f]
  - deemix-webui@5.0.1

## 0.6.0

### Minor Changes

- 9b873d2: Harden the web UI server against cross-origin and LAN requests; it now binds to `127.0.0.1` by default in both the web UI and the GUI. To allow LAN access, set `DEEMIX_HOST=0.0.0.0` or pass `--host 0.0.0.0` (the Docker image already sets `DEEMIX_HOST`). Reverse proxies that rewrite the `Host` header must send `X-Forwarded-Host`, and the post-download command can now only be changed in `config.json`.

### Patch Changes

- Updated dependencies [9b74394]
- Updated dependencies [9b873d2]
  - deemix-webui@5.0.0

## 0.5.3

### Patch Changes

- Updated dependencies [56fe42c]
  - deemix-webui@4.8.0

## 0.5.2

### Patch Changes

- deemix-webui@4.7.2

## 0.5.1

### Patch Changes

- Updated dependencies [f5478e8]
  - deemix-webui@4.7.1

## 0.5.0

### Minor Changes

- a3c71d1: Run deemix in single user mode
- e801e18: Fix cont-init scripts not running

### Patch Changes

- Updated dependencies [a3c71d1]
- Updated dependencies [a3c71d1]
- Updated dependencies [e801e18]
- Updated dependencies [7dcc3b6]
  - deemix-webui@4.7.0

## 0.4.6

### Patch Changes

- Updated dependencies [2c8c5bc]
- Updated dependencies [508a716]
  - deemix-webui@4.6.0

## 0.4.5

### Patch Changes

- deemix-webui@4.5.2

## 0.4.4

### Patch Changes

- Updated dependencies [72b17d0]
  - deemix-webui@4.5.1

## 0.4.3

### Patch Changes

- Updated dependencies [2d3aeb3]
  - deemix-webui@4.5.0

## 0.4.2

### Patch Changes

- Updated dependencies [02cdb0f]
- Updated dependencies [43eb13c]
- Updated dependencies [e11cf95]
- Updated dependencies [8cb72b6]
  - deemix-webui@4.4.1

## 0.4.1

### Patch Changes

- Updated dependencies [49b7795]
- Updated dependencies [a0b3fc8]
  - deemix-webui@4.4.0

## 0.4.0

### Minor Changes

- 2530d26: Remember window size after reopening

## 0.3.12

### Patch Changes

- Updated dependencies [34ce4ff]
  - deemix-webui@4.3.5

## 0.3.11

### Patch Changes

- 9b2d88d: Fix missed packages folder config

## 0.3.10

### Patch Changes

- Updated dependencies [2470a90]
- Updated dependencies [014f8a4]
  - deemix-webui@4.3.4

## 0.3.9

### Patch Changes

- Updated dependencies [fd5103f]
  - deemix-webui@4.3.3

## 0.3.8

### Patch Changes

- 3aaad56: Fix incorrect folder permissions
- Updated dependencies [079a2fd]
  - deemix-webui@4.3.2

## 0.3.7

### Patch Changes

- deemix-webui@4.3.1

## 0.3.6

### Patch Changes

- ee844b6: Added deb maker to the releases

## 0.3.5

### Patch Changes

- Updated dependencies [a56a2d9]
  - deemix-webui@4.3.0

## 0.3.4

### Patch Changes

- 6ea7bd1: Publish as ZIP

## 0.3.3

### Patch Changes

- Updated dependencies [9da832b]
  - deemix-webui@4.2.10

## 0.3.2

### Patch Changes

- deemix-webui@4.2.9

## 0.3.1

### Patch Changes

- 09058b6: Fix missing sqlite library causing crash

## 0.3.0

### Minor Changes

- ae165de: Fix error with better-sqlite package not being found

## 0.2.17

### Patch Changes

- Updated dependencies [70351dd]
  - deemix-webui@4.2.8

## 0.2.16

### Patch Changes

- Updated dependencies [5f610aa]
  - deemix-webui@4.2.7

## 0.2.15

### Patch Changes

- deemix-webui@4.2.6

## 0.2.14

### Patch Changes

- Updated dependencies [a5dc8e6]
  - deemix-webui@4.2.5

## 0.2.13

### Patch Changes

- 2923635: Fix error with better-sqlite3 package crashing app
- Updated dependencies [ba4e572]
  - deemix-webui@4.2.4

## 0.2.12

### Patch Changes

- Updated dependencies [56d4397]
- Updated dependencies [2fc213b]
- Updated dependencies [5aa9f76]
  - deemix-webui@4.2.3

## 0.2.11

### Patch Changes

- Updated dependencies [23f876e]
  - deemix-webui@4.2.2

## 0.2.10

### Patch Changes

- Updated dependencies [061147f]
  - deemix-webui@4.2.1

## 0.2.9

### Patch Changes

- Updated dependencies [748510a]
  - deemix-webui@4.2.0

## 0.2.8

### Patch Changes

- Updated dependencies [44510fd]
  - deemix-webui@4.1.4

## 0.2.7

### Patch Changes

- Updated dependencies [813225f]
  - deemix-webui@4.1.3

## 0.2.6

### Patch Changes

- deemix-webui@4.1.2

## 0.2.5

### Patch Changes

- Updated dependencies [57cf04d]
  - deemix-webui@4.1.1

## 0.2.4

### Patch Changes

- Updated dependencies [b853925]
- Updated dependencies [4a38238]
- Updated dependencies [656a309]
  - deemix-webui@4.1.0

## 0.2.3

### Patch Changes

- Updated dependencies [b55245e]
- Updated dependencies [cb28739]
  - deemix-webui@4.0.3

## 0.2.2

### Patch Changes

- 0a43476: Fix unable to CMD+Q to quit on Mac

## 0.2.1

### Patch Changes

- 48354c5: Fix bug causing built electron app to crash upon opening

## 0.2.0

### Minor Changes

- ea96ba1: Overhaul build pipeline

## 0.1.0

### Minor Changes

- f7f05fc: Monorepo refactor
- 89f300d: Add GUI build and release workflow

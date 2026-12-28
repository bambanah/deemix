# Deemix

This is the monorepo for the revived Deemix project, originally created by the very talented [RemixDev](https://gitlab.com/RemixDev).

The docker image was heavily inspired by the fantastic work of [Bockiii](https://gitlab.com/Bockiii/deemix-docker).

### Packages in this Repo

- **deezer-sdk**: Wrapper for Deezer's [API](https://developers.deezer.com/api)
- **deemix**: The brains of the operation
- **webui**: [Vue.js](https://vuejs.org/) + [Express](https://expressjs.com/) web interface
- **gui**: Packaged [Electron](https://www.electronjs.org/) app

<a href='https://ko-fi.com/L3L71IQN1F' target='_blank'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi6.png?v=6' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

## Downloads

### Standalone Electron App

[https://github.com/bambanah/deemix/releases](https://github.com/bambanah/deemix/releases)

Note: The app is not signed (because it's crazy expensive), so you'll need to disable the security warnings when running it.

#### For MacOS

```bash
xattr -d com.apple.quarantine /Applications/deemix.app
```

Modify path if installed to a different locaiton

### Docker Image

Deemix is also available as a [docker image](https://github.com/bambanah/deemix/pkgs/container/deemix).

#### Example Usage

```bash
docker run -d --name Deemix \
  -v /path/to/music:/downloads \
  -v /path/to/config:/config \
  -p 6595:6595 \
  ghcr.io/bambanah/deemix:latest
```

#### Parameters

All paremeters are optional - if not specified, the default value will be used.

You'll probably want to at least map the download and config folders, as well as the port.

| Parameter                               | Description                                               | Default      |
| --------------------------------------- | --------------------------------------------------------- | ------------ |
| `-v /path/to/music:/downloads`          | Path to the music folder                                  |              |
| `-v /path/to/config:/config`            | Path to the config folder                                 |              |
| `-p 6595:6595`                          | Port mapped to the host                                   |              |
| `-e DEEMIX_SERVER_PORT=6595`            | Port to expose the server on                              | `6595`       |
| `-e DEEMIX_DATA_DIR=/config`            | Path to the config folder                                 | `/config`    |
| `-e DEEMIX_MUSIC_DIR=/downloads`        | Music folder path, overrides the GUI setting when set     | `/downloads` |
| `-e DEEMIX_HOST=0.0.0.0`                | Host to bind the server to                                | `0.0.0.0`    |
| `-e DEEMIX_SINGLE_USER=true`            | Enables single user mode                                  | `true`       |
| `-e DEEMIX_ARL=<arl>`                   | Logs everyone in with this ARL                            |              |
| `-e PUID=1000`                          | User ID to use for downloaded files                       | `1000`       |
| `-e PGID=1000`                          | Group ID to use for downloaded files                      | `1000`       |
| `-e UMASK_SET=022`                      | Set umask                                                 | `022`        |
| `-e DISABLE_OWNERSHIP_CHECK=true`       | Disable ownership fix on container start globally         |              |
| `-e DISABLE_OWNERSHIP_CHECK_MUSIC=true` | Disable ownership fix on container start for music files  |              |
| `-e DISABLE_OWNERSHIP_CHECK_DATA=true`  | Disable ownership fix on container start for config files |              |

#### Logging in

Log in through the web UI, or set `DEEMIX_ARL` to your own ARL to have the server log in by itself.

> [!WARNING]
> In single user mode, **everyone who can open the web UI uses the same Deezer account**: the one set
> with `DEEMIX_ARL`, or else the last one that logged in. This is the default in Docker. Don't expose
> the server to the internet or to people you don't trust.
>
> An ARL gives access to your Deezer account, so treat it like a password and don't share it.

`DEEMIX_ARL` turns on single user mode and takes priority over the saved login, but isn't saved
itself. While it's set, logging out only lasts until the page is reloaded.

If Deezer rejects that ARL, for example because it has expired, nobody is logged in automatically.
Everyone can then log in with their own ARL, which isn't saved on the server or shared.

#### CLI

The `deemix` CLI is available inside the running container, so downloads can be triggered from
the host (from a cron job, for example):

```bash
docker exec Deemix deemix https://www.deezer.com/track/3135556
docker exec Deemix deemix -b flac -p /downloads/singles https://www.deezer.com/track/3135556
```

| Flag                | Description                                             |
| ------------------- | ------------------------------------------------------- |
| `-p, --path <path>` | Downloads into the given folder instead of `/downloads` |
| `-b, --bitrate <t>` | Overrides the configured bitrate - `128`, `320`, `flac` |

You must be logged in first. Logging in through the web UI is enough - the CLI reads the same
credentials. Alternatively, run it interactively once to be prompted for an ARL:

```bash
docker exec -it Deemix deemix https://www.deezer.com/track/3135556
```

Without a valid ARL and without a TTY, the command exits 1 rather than waiting for input.
Downloads are performed as `PUID:PGID`, so files are owned the same way as web UI downloads.

### Nix Flake

Build and run the webui server or cli reproducibly with [Nix](https://nixos.org) (flakes enabled):

```bash
nix run github:bambanah/deemix#webui      # start the webui server on 127.0.0.1:6595
nix run github:bambanah/deemix#cli -- <url>  # download a track/playlist

nix build github:bambanah/deemix#webui    # build only, result in ./result
```

A dev shell with the pinned node + pnpm is available via `nix develop`.

### Running behind a reverse proxy

To open deemix at your own web address through a reverse proxy like Caddy or nginx, tell deemix that address before starting it by setting the `DEEMIX_ALLOWED_HOSTS` environment variable, for example `DEEMIX_ALLOWED_HOSTS=music.example.com`. Otherwise deemix will refuse requests from the proxy. To use more than one address, separate them with commas. Docker users can skip this step.

If you use nginx, also add `proxy_set_header X-Forwarded-Host $host;` to its config for deemix.

If the page shows a blank screen or a "403" error, check the deemix log for a line starting with "Rejected". It shows the address deemix received, which you can add to `DEEMIX_ALLOWED_HOSTS`.

## Feature requests

Before asking for a feature make sure there isn't already an [open issue](https://github.com/bambanah/deemix/issues).

## Developing

This repo uses [pnpm](https://pnpm.io/) for package management and [Turborepo](https://turbo.build/repo/docs) for monorepo management.

### Dependencies

- Install Node.js 24.x
- Enable pnpm:
  ```bash
  corepack enable
  ```

### Local Development

1. Clone the repository
   ```bash
   git clone https://github.com/bambanah/deemix.git
   # - OR -
   gh repo clone bambanah/deemix
   ```
2. Install dependencies
   ```bash
   pnpm i
   ```
3. Start development server

   ```bash
   pnpm dev
   ```

   - This will start the development server on port 6595
   - It will also watch for changes in dependencies and hot reload the app

### Building the Docker Image

A docker image can be built with the provided Dockerfile.

```bash
docker build -t deemix .
```

### Packaging the Electron GUI

A distributable GUI app can be built with the following command:

```bash
pnpm make
```

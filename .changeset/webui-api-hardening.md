---
"deemix-webui": major
"deemix-gui": minor
---

Harden the web UI server against cross-origin and LAN requests; it now binds to `127.0.0.1` by default in both the web UI and the GUI. To allow LAN access, set `DEEMIX_HOST=0.0.0.0` or pass `--host 0.0.0.0` (the Docker image already sets `DEEMIX_HOST`). Reverse proxies that rewrite the `Host` header must send `X-Forwarded-Host`, and the post-download command can now only be changed in `config.json`.

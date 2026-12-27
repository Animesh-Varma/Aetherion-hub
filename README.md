# Aetherion Hub

Plugins, manifests and READMEs for [Aetherion](https://github.com/Animesh-Varma/Aetherion-app).

**Also see:** [Aetherion app](https://github.com/Animesh-Varma/Aetherion-app) · [Aetherion SDK](https://github.com/Animesh-Varma/Aetherion-SDK) · [SDK availability](https://animesh-varma.github.io/Aetherion-SDK/) · [Hub storefront](https://animesh-varma.github.io/Aetherion-hub/)

> **Status:** public v0.0.1 preview. The Hub is a curated public registry for Aetherion plugins, licensed **GPL-3.0-or-later**.

## What the Hub is

The Hub is the authoritative listing for plugins available to the Aetherion Android app:

- `plugins/index.json` — schema-1 index of listed plugins and their paths.
- `plugins/<id>/manifest.json` — plugin metadata, publisher, version, bundle hash, requested scopes and optional `logo`.
- `plugins/<id>/README.md` — user/developer README shown in the app and on the storefront.
- `plugins/<id>/<id>.py` — the plugin bundle, pinned by SHA-256.
- `plugins/<id>/logo.svg` — optional local logo referenced by `manifest.json`.

The storefront (`index.html`, `assets/`) is a static, dependency-free site (no CDN, fonts or analytics) that reads `plugins/index.json`, manifests, READMEs and optional logos directly from this repository. It cannot install plugins.

The app's Hub metadata sync fetches only `plugins/index.json`, manifests, READMEs and optional logos; it never downloads `.py` bundles. A bundle is downloaded only when you open a plugin page in Aetherion, review it and tap **Install**; the app's consent prompt is shown and the SHA-256 must match the manifest before the bundle is loaded.

## Registry and manifest schema

### `plugins/index.json`

| Field | Meaning |
|---|---|
| `schema` | Registry format version (`1`). |
| `name` | Registry name (`Aetherion Hub`). |
| `updated` | Last update date (`YYYY-MM-DD`). |
| `plugins[]` | Entries with `id`, `version`, `manifest`, `readme`, `bundle` and `hash`. |
| `plugins[].readme` | Path to the plugin README (`plugins/<id>/README.md`). |

### `plugins/<id>/manifest.json`

| Field | Meaning |
|---|---|
| `id`, `module`, `title`, `version` | Stable plugin ID; `custom.<id>` module; display title; must match the index version. |
| `publisher` | Display name and unique publisher ID. |
| `description`, `action_label` | Short description; primary in-app action label. |
| `confirm_run`, `confirm_title`, `confirm_message` | Optional confirmation dialog before the plugin runs. |
| `source`, `hub_reviewed` | Must be `"hub"` and `true` for listed Hub plugins. |
| `hash`, `bundle` | SHA-256 of bundle bytes; path `plugins/<id>/<id>.py`. |
| `logo` | Optional local logo path `plugins/<id>/logo.svg` (folder must match plugin ID; no remote URLs). |
| `background_sync_seconds` | Base interval for declared background plugins; `0` means no automatic runs. |
| `permissions.actions` | Host actions the plugin may call (for example `notes.read`, `notes.create`, `profile.read`, `media.read`). |
| `permissions.network_domains` | Exact HTTPS hostnames the plugin may reach. |
| `permissions.storage` | Whether the plugin may persist local settings. |
| `permissions.secrets` | Field names stored as Keystore-backed secrets. |
| `permissions.background_work` | Whether background work is declared (requires separate explicit opt-in in the app). |
| `permissions.no_step` | `true` skips the host's automatic read-only preparation before actions. |

Invariants:

- The index `hash`, manifest `hash` and SHA-256 of `plugins/<id>/<id>.py` must match.
- `logo`, when present, must match `^plugins/<id>/logo\.svg$` and is loaded only from this repository.
- Version, hash, manifest, README, logo (if any) and index entry are updated together; bump the version when a bundle changes.
- **Signature and allowlist verification are not implemented yet.** Hash binding detects byte changes; it does not prove authorship.

## What "Reviewed" means

**Reviewed** means the plugin is listed in the Hub and reviewed by Aetherion maintainers. It is a curation label, not a security audit or guarantee; plugins run in the app's restricted in-process Python sandbox (AST/runtime allowlists, not OS-process isolation). **Included** is reserved for app-owned plugins, and **Unlisted** local plugins have no Hub manifest.

## Report or submit a plugin

- **[Report a plugin](https://animesh-varma.github.io/Aetherion-hub/#/report):** structured form that opens your email app with a pre-filled message to [animesh_varma@protonmail.com](mailto:animesh_varma@protonmail.com). Nothing is sent from the web page; review and send the email yourself, or email directly.
- **[Submit a plugin](https://animesh-varma.github.io/Aetherion-hub/#/submit):** structured proposal form that likewise opens your email app with the details pre-filled. Submissions must be your own work or GPL-3.0-or-later compatible and contain no secrets, credentials or private data.

The storefront forms do not use a backend or third-party form service; delivery happens only from your email app and cannot be confirmed from the page.

## Repository layout

```
Aetherion-hub/
├─ index.html, assets/             # static storefront (no external dependencies)
├─ plugins/
│  ├─ index.json
│  └─ <id>/
│     ├─ manifest.json
│     ├─ README.md
│     ├─ <id>.py
│     └─ logo.svg                  # optional
└─ LICENSE
```

## Contributing

1. Update the bundle, manifest, README and index entry together and keep hashes identical.
2. Request only the scopes the plugin actually uses; keep plugins local-first.
3. Submit changes by pull request with a Developer Certificate of Origin sign-off (`Signed-off-by:`).
4. Contributions are accepted **inbound=outbound** under GPL-3.0-or-later; no CLA is required.
5. Do not include credentials, secrets, private data or third-party assets without compatible terms.

Review is manual and best-effort.

## License

Copyright (C) 2026 Animesh Varma. Licensed under the **GNU General Public License v3.0 or later (GPL-3.0-or-later)**; see `LICENSE`. Distributed without warranty.

## Disclaimer

Aetherion is an independent project and is not affiliated with, authorized by or endorsed by Meta Platforms, Inc. or Instagram. Use test accounts and comply with applicable terms.

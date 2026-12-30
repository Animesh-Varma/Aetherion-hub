<img src="logo.svg" width="72" height="72" alt="Aetherion logo">

# AETHERION HUB

**The plugin listing and storefront for Aetherion, an independent local-first Android client for Instagram.**

![Version](https://img.shields.io/badge/Version-v0.0.1%20Preview-blue?style=flat-square)
![License: GPL v3](https://img.shields.io/badge/License-GPLv3-green.svg?style=flat-square)

[Aetherion](https://github.com/Animesh-Varma/Aetherion) · [Aetherion-app](https://github.com/Animesh-Varma/Aetherion-app) · [Aetherion-SDK](https://github.com/Animesh-Varma/Aetherion-SDK) · [Hub storefront](https://animesh-varma.github.io/Aetherion-hub/)

Aetherion Hub is where the Aetherion app looks for plugins, and where you can browse them in the browser. Each plugin lives in its own folder here, with a manifest, bundle, README and optional logo.

> [!NOTE]
> **Status:** public v0.0.1 preview. The Hub is a curated public listing for Aetherion plugins, licensed **GPL-3.0-or-later**.
>
> **2FA:** accounts with two-factor authentication are not currently supported by the Aetherion app.
>
> Aetherion is an independent project, not affiliated with, authorized by, or endorsed by Meta Platforms, Inc. or Instagram. This is an unofficial client and plugin listing for personal use, provided as-is and at your own risk.

---

## What the Hub is

The Hub is where the Aetherion Android app looks for available plugins. Each plugin lives in its own folder:

- `plugins/index.json` — schema-1 index of listed plugins and their paths.
- `plugins/<id>/manifest.json` — plugin metadata, publisher, version, bundle hash, requested scopes and optional `logo`.
- `plugins/<id>/README.md` — the plugin's page, shown in the app and on the storefront.
- `plugins/<id>/<id>.py` — the plugin bundle, pinned by SHA-256.
- `plugins/<id>/logo.svg` — optional local logo referenced by `manifest.json`.

The storefront (`index.html`, `assets/`) is a small static site with no CDN, web fonts or analytics. It reads the index, manifests, READMEs and logos straight from this repo. It's for browsing only — it can't install plugins, and it provides a search box and result count only (no filter or sort control).

When Aetherion syncs Hub metadata it only fetches `index.json`, manifests, READMEs and logos; it never downloads `.py` bundles. A bundle is downloaded only after you open a plugin page in the app, read it and tap **Install**. The consent prompt shows the requested permissions, and the SHA-256 has to match the manifest before the bundle is loaded.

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
| `developer_email` | Optional but recommended contact email shown on the storefront plugin page and in the app (mailto contact). |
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

**Reviewed** means the plugin is listed in the Hub and looked over by Aetherion's maintainer. It's a curation label, not a security audit or guarantee — plugins run in the app's restricted in-process Python sandbox (AST/runtime allowlists, not OS-process isolation). **Included** is reserved for app-owned plugins, and **Unlisted** local plugins have no Hub manifest.

## Report or submit a plugin

- **[Report a plugin](https://forms.gle/ciwifu6R62FmUgBB7):** opens the Hub report form in a new tab.
- **[Submit a plugin](https://forms.gle/kAtqbz25WWVU88Vt9):** opens the Hub submission form in a new tab. Submissions must be your own work or GPL-3.0-or-later compatible, and contain no secrets, credentials or private data. Include an optional but recommended `developer_email` in the manifest so users can reach the plugin developer.

The storefront links straight to these Google Forms.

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

1. Update the bundle, manifest, README and index entry together and keep the hashes identical.
2. Ask only for the scopes the plugin actually uses; keep plugins local-first.
3. Send changes as a pull request with a Developer Certificate of Origin sign-off (`Signed-off-by:`).
4. Contributions are accepted **inbound=outbound** under GPL-3.0-or-later; no CLA is required.
5. Don't include credentials, secrets, private data or third-party assets without compatible terms.

Review is manual and best-effort.

## License

Copyright (C) 2026 Animesh Varma. Licensed under the **GNU General Public License v3.0 or later (GPL-3.0-or-later)**; see `LICENSE`. Distributed without warranty.

---

## Contact

If you have questions, plugin ideas, or want to help:

Email: `animesh_varma@protonmail.com`

**Note:** I am a high school student building this project in my spare time. Running a plugin registry and reviewing submissions is an ongoing learning process, so there will be mistakes and rough edges. Contributors, pull requests, plugin ideas and general advice are always more than welcome!

# Aetherion Hub

**Authoritative plugin registry for Aetherion: reviewed manifests, READMEs and versioned plugin bundles.**

> **Status: public v0.0.1 preview.** The repository contains the schema-1 `plugins/index.json`
> index, per-plugin folders with README/manifest/bundle for Profile Viewer, Set Note and
> Euterpe (all v0.0.1). The Aetherion app packages a metadata snapshot of this Hub (manifests +
> READMEs only, no `.py` files) and its Hub tab lists that cached metadata and can sync newer
> manifests/READMEs from this public repository. **A live `.py` download/install flow and
> signature/allowlist verification are not implemented yet.** Nothing here is production-ready
> or a security guarantee.

Project reference pages / availability sketch: <https://animesh-varma.github.io/Aetherion-SDK/>

---

## What the Hub is

The Aetherion Hub is the planned source of truth for **Hub-reviewed** Aetherion plugins:

- **`plugins/index.json`** — a small, versioned index of published plugin IDs, versions, bundle paths, manifest paths and bundle hashes.
- **`plugins/<id>/manifest.json`** — the authoritative manifest for a plugin: display metadata, version, publisher, confirmation copy, bundle hash, background-sync setting and requested scopes.
- **`plugins/<id>/<id>.py`** — the reviewed plugin source bundle. Each bundle is pinned to the manifest/registry hash.

The Hub does **not** execute plugins and is not an app runtime, marketplace backend, or signing service. Today it is a curated public git repository. The app's Hub tab reads a bundled snapshot/cache of the Hub manifests and READMEs and can sync updated metadata (never `.py` bundles) from this repository. A live manifest-verified bundle download/install and consent flow is not implemented yet.

The Aetherion app, SDK and this Hub are early public proof-of-concept work (v0.0.1). Use test accounts and devices you control; review limitations before relying on anything here.

---

## Repository layout

```
Aetherion-hub/
├─ README.md
└─ plugins/                            # one folder for all plugin entries
   ├─ index.json                       # schema-1 index of plugin folders
   ├─ profile_viewer/
   │  ├─ README.md
   │  ├─ manifest.json
   │  └─ profile_viewer.py             # bundle (not downloaded by app metadata sync)
   ├─ set_note/
   │  ├─ README.md
   │  ├─ manifest.json
   │  └─ set_note.py
   └─ euterpe/
      ├─ README.md
      ├─ manifest.json
      └─ euterpe.py
```

---

## Registry schema (`plugins/index.json`)

`plugins/index.json` is a JSON object with `schema: 1`:

| Field | Meaning |
|---|---|
| `schema` | Registry format version; currently `1`. |
| `name` | Human-readable registry name (`Aetherion Hub`). |
| `updated` | Date of the last registry update (`YYYY-MM-DD`). |
| `plugins[]` | One entry per published plugin version. |

Each entry in `plugins[]` contains:

| Field | Meaning |
|---|---|
| `id` | Stable plugin identifier (for example `euterpe`). |
| `version` | Published plugin version. |
| `bundle` | Path to the bundle file, relative to the repository root. |
| `manifest` | Path to the authoritative manifest, relative to the repository root. |
| `hash` | SHA-256 of the exact bundle file bytes. |

Invariants:

- Each `(id, version)` appears at most once in the registry.
- `hash` matches both the manifest's `hash` field and the SHA-256 of the bundle file at `bundle`.
- IDs do not collide with Aetherion's built-in plugin IDs (the app also enforces this at manifest-check time).

---

## Manifest schema (`plugins/<id>/manifest.json`)

A manifest is the app-facing source of truth for a Hub plugin. The plugin's own Python metadata constants are **not** trusted by the app for display, versioning, authorship or verification.

| Field | Meaning |
|---|---|
| `id` | Stable plugin ID. |
| `module` | Python module name the host will load (for example `plugins.euterpe`). |
| `title` | Display title. |
| `version` | Manifest version; must match the registry entry and bundle filename. |
| `publisher` | Publisher/author name shown in the app. |
| `description` | Short user-facing description. |
| `source` | Must be `"hub"` for Hub manifests. |
| `hub_reviewed` | Must be `true` for a Hub-reviewed manifest. |
| `action_label` | Primary action label in the plugin UI (for example `Update note`). |
| `confirm_run` | Whether the host shows a confirmation dialog before running. |
| `confirm_title`, `confirm_message` | Copy for that confirmation dialog. |
| `hash` | SHA-256 of the bundle; must match the registry and actual bundle bytes. |
| `bundle` | Bundle path relative to the repository root. |
| `background_sync_seconds` | Host auto-run interval for manifest-declared background plugins; `0` means no automatic background runs. |
| `permissions.actions` | Host actions the plugin may call (for example `notes.read`, `notes.create`, `profile.read`). |
| `permissions.network_domains` | Exact HTTPS hostnames the plugin may reach through the host network action. |
| `permissions.storage` | Whether the plugin may persist non-ephemeral settings. |
| `permissions.secrets` | Field names the plugin may store as Keystore-backed secrets. |
| `permissions.background_work` | Explicit opt-in for running/triggering work while the app is not in the foreground; default is `false`. |
| `permissions.no_step` | When `false` (default), the host performs its automatic native read-only preparation before relevant actions; `true` opts the plugin out. |

Manifest checks the app applies before treating a Hub manifest as authoritative include: valid ID/module/title/version/publisher/hash, `source == "hub"`, `hub_reviewed == true`, matching module, matching bundle hash, and an ID unique against built-ins and other discovered plugins. **Signature and allowlist verification is not implemented yet**; a matching SHA-256 is an integrity binding, not proof of authorship.

---

## Hash binding

Every bundle is bound to its manifest and registry entry by SHA-256:

```sh
shasum -a 256 plugins/<id>/<id>.py
```

The output must equal both `plugins/index.json`'s `hash` for that entry and the manifest's `hash`. When a bundle changes, update the manifest and registry together and publish a new version path (for example `euterpe-1.3.0.py`) rather than silently rewriting a published version. Hashing detects accidental or unauthorized byte changes only; it does **not** replace signatures or publisher authentication, which are future work.

---

## Initial plugins

| Plugin | Version | Host scopes / settings | Summary |
|---|---|---|---|
| **Profile Viewer** (`profile_viewer`) | `0.0.1` | `profile.read`; no storage; foreground only (`background_work: false`) | Opens any profile the signed-in account can view, including private mutuals; displays avatar, bio, links, highlights and posts grid. |
| **Set Note** (`set_note`) | `0.0.1` | `notes.create`; local settings storage; foreground only | Shares a note with text, native music search, location, GIF, themes or normal colors, audience and comments. |
| **Euterpe** (`euterpe`) | `0.0.1` | `media.read`, `notes.read`, `notes.create`; exact HTTPS host `lfm.xiffy.nl`; settings storage; **`background_work: true`**; `background_sync_seconds: 60`; no API-key secret | Uses the device current media session when available (event-driven, no network polling) and otherwise reads the public community Last.fm RSS feed at `lfm.xiffy.nl` with only a username. Updates an Instagram Note with themes, normal `user_led_customization` colors, text/GIF idle fallbacks, optional matching music and a two-minute idle check after local playback stops. Auto-sync skips duplicate writes until source/track/text/theme/username changes; automatic idle-without-stored-GIF falls back to text. |

### Euterpe details

- **Username-only input:** no Last.fm API key or secret field; network access is limited to `lfm.xiffy.nl` through the host text-read action. Euterpe does not scrobble anything to Last.fm; it reads the public feed to display the latest track.
- **Background behaviour:** declares `background_work: true`; local media changes trigger immediate updates through the host, while `background_sync_seconds: 60` is only the low-frequency Last.fm fallback. When local playback stops, the host waits two minutes before an idle check (and does not poll Last.fm during that grace when local media is in control). A foreground service with a notification keeps eligible background updates alive while Aetherion is not in the foreground. `_auto_sync` avoids rewriting the Note until source/track/text/theme/username changes; an automatic idle run without a stored ephemeral GIF falls back to text.
- **Note options:** text template with `{title}`, `{artist}`, `{album}`; optional matching Instagram music attachment; themes (animated presets) or normal colors (`user_led_customization`); text/GIF idle fallbacks in Text, GIF, Text + GIF, and theme combinations; Friends/Close Friends visibility; comments toggle.
- **Confirmations:** manual runs ask for confirmation because they replace the current Note.

Plugin folders under `plugins/<id>/` contain the README, manifest and bundle copied from the corresponding Aetherion SDK example plugins. Changes should originate in the SDK examples, be reviewed together, and then be published here with a matching manifest/index version and hash. The app metadata sync downloads only manifests/README/index, not `.py` bundles.

---

## Trust labels and what "Hub reviewed" means

The app distinguishes three sources. Only the first two imply any curation by the Aetherion project:

| Label | Source | What it means |
|---|---|---|
| **Built-in** | App-owned manifest in `aetherion-app` | Ships with the app; metadata/scopes come from the app's own manifest. |
| **Hub reviewed** | This repository's authoritative manifest + matching bundle hash | The plugin version is listed in the Hub registry with a reviewed manifest and matching bundle hash. It is a curation/listing label, **not** a security guarantee or formal audit. |
| **Unofficial — at your own risk** | Locally imported `.py` file with no Hub manifest | User-supplied code; metadata constants are not trusted; the app shows the file SHA-256 and requires consent. Only import files you trust. |

Current status: the app's Hub tab lists **Hub reviewed** entries from the bundled/synced Hub metadata snapshot; a plugin cannot earn the label by editing its own Python constants because the app only accepts a manifest from the authoritative Hub metadata matching the checks above. Built-ins show **Built-in**, local custom files show **Unofficial — at your own risk**. Signature/allowlist verification remains future work; no `.py` bundle download/install is wired yet.

---

## Consent, permissions and no-sandbox caveat

- New installs/enables show a consent sheet listing title, version, publisher, source, bundle hash, declared scopes, and the in-process Python/no-sandbox warning. Only Hub-reviewed plugins can offer a persisted opt-out for that plugin's future updates while scopes stay unchanged; brand-new Hub installs and scope expansions still prompt. Custom/unofficial plugins never get a persisted opt-out.
- The host enforces action scopes (e.g. `notes.read`, `notes.create`, `profile.read`), exact HTTPS network domains, storage and secret field handling. Disabling a plugin clears its consent and stored secrets while keeping saved settings; deleting also clears saved settings.
- **In-process Python is not a sandbox.** Plugins run inside the app process with its permissions. Hub review reduces obvious risk through source review and manifest scoping, but it cannot make an untrusted plugin safe; install only plugins you trust and use a test account/device for PoC work.
- `background_work` and `no_step` are explicit permissions/behaviour flags; the manifest's `background_sync_seconds` controls host auto-run cadence for background-capable plugins. Plugins should not script native preparation steps themselves unless they opt out with `no_step: true`.

---

## What is not implemented yet

- **Live Hub bundle download/install in the app:** the Hub tab lists and syncs metadata (manifest + README) only; downloading/installing `.py` bundles and signature/allowlist verification are not wired yet.
- **Signature or allowlist verification:** bundle hashes are checked for integrity, but there is no signed manifest, publisher key or allowlist enforcement yet.
- **Automated publishing/review infrastructure:** manifests and bundles are maintained manually in git; there are no CI release jobs, review bots or automatic rollback.
- **Sandboxing:** plugin code runs in-process and is not isolated.
- **Production hardening/licensing:** this is an early PoC; no production claims are made and licensing is deferred (see below).

---

## Contributing and review

The Hub is maintained as a curated repository for the Aetherion PoC:

1. Propose plugin changes with the bundle source and any SDK example update first. Do not put trusted metadata, credentials, secrets or local paths in bundles.
2. Add or update the manifest under `plugins/<id>/manifest.json` with the new version, exact scopes and confirmation copy.
3. Place the bundle at `plugins/<id>/<id>.py` and compute its SHA-256.
4. Add the matching entry to `plugins/index.json`; ensure registry, manifest and bundle hashes agree.
5. Run the Aetherion app/SDK tests covering plugin contracts and manifests before requesting review.
6. Review is manual and best-effort: the maintainer checks plugin behaviour, declared scopes, permissions, copy and hashes. Review is not a legal or security certification, and no signature/allowlist process exists yet.
7. Do not publish or redistribute Hub content until the project's licensing decision is made.

---

## Licensing

No license has been chosen for the Aetherion Hub repository yet; the project-wide license decision is deferred and intended to be unified across Aetherion repositories later.

The bundled plugin source files mirror Aetherion SDK examples. The SDK repository currently carries GPL-3.0-or-later; check the SDK repository's license and notices before redistributing any bundle. Until a project-wide license is finalized, do not assume rights to redistribute these files beyond private testing.

---

## Disclaimer

Aetherion is an independent, early-stage security-research/proof-of-concept project for local-first automation on devices and accounts you control. It is not affiliated with, authorized by, or endorsed by Meta Platforms, Inc. or Instagram. Protocol behaviour may change and platform terms/account risk apply. Use test accounts and comply with applicable terms.

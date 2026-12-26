# Aetherion Hub

**Authoritative plugin registry for Aetherion: reviewed manifests, READMEs and plugin bundles.**

> **Status: public v0.0.1 (Hedgehog) preview.** The repository contains the schema-1
> `plugins/index.json` index and per-plugin folders with README/manifest/bundle for Profile
> Viewer, Set Note and Euterpe (all v0.0.1). The Aetherion app packages a metadata snapshot of
> this Hub (manifests + READMEs only, no `.py` files) and its Hub tab lists that cached metadata
> and can sync newer manifests/READMEs from this public repository. A `.py` bundle is downloaded
> only when the user explicitly opens a plugin page and completes the 10-second install
> warning/consent; nothing is installed silently. Signature/allowlist verification is not
> implemented yet, and **Reviewed is a curation label, not a security audit**. Nothing here
> is production-ready or a security guarantee.

Hub remote branch: `master` (default branch switch pending).

**Web storefront:** <https://animesh-varma.github.io/Aetherion-hub/> (static site served from the `master` branch root; GitHub Pages source branch must be set to `master` in repo settings — the API cannot change this without admin access). Project reference pages / availability sketch: <https://animesh-varma.github.io/Aetherion-SDK/>

### Web storefront

The repository root ships a self-contained static storefront (`index.html`, `assets/style.css`, `assets/app.js`, `assets/markdown.js`, `.nojekyll`) with no external CDN, fonts, analytics or build step:

- **Home:** header, search and scope filters, plugin cards with title, publisher, version, short description, **Reviewed** status and scope chips; light/dark theme toggle; responsive layout.
- **Plugin page (`#/plugin/<id>`):** metadata, rendered README Markdown (safe/escaped, headings/lists/code/tables/links), permission/scopes chips, manifest/raw `.py` links, and in-app install instructions (Hub → plugin page → README → Install → 10-second warning/consent → SHA-256 + static-scope verification).
- The browser storefront has **no direct app-install API** and never executes plugin code. Data comes from `plugins/index.json`, each `plugins/<id>/manifest.json` and `plugins/<id>/README.md`; raw plugin file URLs are unchanged.
- GitHub Pages currently renders the README until the Pages source is switched to `master` root with `.nojekyll`; the `master` branch is the intended deployment branch (local `main` may mirror it for compatibility).

---

## What the Hub is

The Aetherion Hub is the planned source of truth for **Reviewed** Aetherion plugins:

- **`plugins/index.json`** — a small index of published plugin IDs, versions, manifest paths, README paths, bundle paths and bundle hashes.
- **`plugins/<id>/manifest.json`** — the authoritative manifest for a plugin: display metadata, version, publisher (display name and unique publisher ID), confirmation copy, bundle hash, background-sync setting and requested scopes.
- **`plugins/<id>/README.md`** — the user/developer-facing README synced into the app's local Hub cache.
- **`plugins/<id>/<id>.py`** — the reviewed plugin source bundle. Each bundle is pinned to the manifest/index hash; the app metadata sync never downloads `.py` files.

The Hub does **not** execute plugins and is not an app runtime, marketplace backend, or signing service. For v0.0.1 it is a curated public git repository. The app's Hub tab reads a metadata snapshot/cache of the Hub manifests and READMEs and can sync updated metadata (never `.py` bundles) from this repository. A `.py` bundle is fetched only on explicit user request from a plugin page, verified against the manifest SHA-256, and installed only after the 10-second warning/consent. **Reviewed means listed/curated in this repository, not a security audit.**

App install and update behaviour for this Hub:

- Metadata sync fetches only `plugins/index.json`, manifests and READMEs; it never downloads `.py` bundles.
- A `.py` bundle is fetched only after the user opens the plugin page, reads the README, taps **Install**, and waits through the **10-second warning/consent**. The bundle SHA-256 must match the manifest before it is saved and loaded.
- Background auto-updates are **experimental** and require a separate explicit opt-in consent per plugin; scope or `background_sync_seconds` changes re-prompt.
- The **"don't show this again"** option is stored per plugin ID and only skips repeat update consent for that plugin while its scopes and `background_sync_seconds` are unchanged; brand-new Hub installs and any change still prompt. Nothing installs silently.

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
| `name` | Readable registry name (`Aetherion Hub`). |
| `updated` | Date of the last registry update (`YYYY-MM-DD`). |
| `plugins[]` | One entry per published plugin id (currently the three initial plugins, all `0.0.1`). |

Each entry in `plugins[]` contains:

| Field | Meaning |
|---|---|
| `id` | Stable plugin identifier (for example `euterpe`). |
| `version` | Published plugin version (must match the manifest's `version`). |
| `manifest` | Path to the authoritative manifest (`plugins/<id>/manifest.json`). |
| `readme` | Path to the plugin README (`plugins/<id>/README.md`), fetched by app metadata sync. |
| `bundle` | Path to the bundle file (`plugins/<id>/<id>.py`). |
| `hash` | SHA-256 of the exact bundle file bytes. |

Invariants:

- Each `(id, version)` appears at most once in the registry.
- `hash` matches both the manifest's `hash` field and the SHA-256 of the bundle file at `bundle`.
- Initial entries (Profile Viewer, Set Note, Euterpe, all `0.0.1`) are installable Hub plugins; the app ships only this metadata/README snapshot and installs a plugin on explicit request. Future curated Hub plugins must use unique IDs and a `custom.<id>` module name.

---

## Manifest schema (`plugins/<id>/manifest.json`)

A manifest is the app-facing source of truth for a Hub plugin. The plugin's own Python metadata constants are **not** trusted by the app for display, versioning, authorship or verification.

| Field | Meaning |
|---|---|
| `id` | Stable plugin ID. |
| `module` | Python module name the host will load for an installed Hub plugin (for example `custom.euterpe`). |
| `title` | Display title. |
| `version` | Manifest version; must match the `plugins/index.json` entry (bundle filenames stay fixed as `plugins/<id>/<id>.py`). |
| `publisher` | Publisher display name **and unique publisher ID**. Existing publisher `Animesh Varma` stays; future/new publishers must use a unique publisher ID. |
| `description` | Short user-facing description. |
| `source` | Must be `"hub"` for Hub manifests. |
| `hub_reviewed` | Must be `true` for a curated Reviewed Hub manifest. |
| `action_label` | Primary action label in the plugin UI (for example `Update note`). |
| `confirm_run` | Whether the host shows a confirmation dialog before running. |
| `confirm_title`, `confirm_message` | Copy for that confirmation dialog. |
| `hash` | SHA-256 of the bundle; must match the index entry and actual bundle bytes. |
| `bundle` | Bundle path relative to the repository root (`plugins/<id>/<id>.py`). |
| `readme` | Present only in `plugins/index.json`; points at `plugins/<id>/README.md`. |
| `background_sync_seconds` | Host auto-run base interval for manifest-declared background plugins; `0` means no automatic background runs. Changing it invalidates prior consent and re-prompts; background auto-run also requires a separate explicit opt-in. |
| `permissions.actions` | Host actions the plugin may call (for example `notes.read`, `notes.create`, `profile.read`). |
| `permissions.network_domains` | Exact HTTPS hostnames the plugin may reach through the host network action. |
| `permissions.storage` | Whether the plugin may persist non-ephemeral settings. |
| `permissions.secrets` | Field names the plugin may store as Keystore-backed secrets. |
| `permissions.background_work` | Explicit opt-in for running/triggering work while the app is not in the foreground; default is `false`. |
| `permissions.no_step` | When `false` (default), the host performs its automatic native read-only preparation before relevant actions; `true` opts the plugin out. |

Manifest checks the app applies before treating a Hub manifest as authoritative include: valid ID/module/title/version/publisher/hash, `source == "hub"`, `hub_reviewed == true`, matching `custom.<id>` module, matching bundle hash, and an ID unique against included app plugins and other discovered plugins. **Signature and allowlist verification is not implemented yet**; a matching SHA-256 is an integrity binding, not proof of authorship.

---

## Hash binding

Every bundle is bound to its manifest and registry entry by SHA-256:

```sh
shasum -a 256 plugins/<id>/<id>.py
```

The output must equal both `plugins/index.json`'s `hash` for that entry and the manifest's `hash`. Bundle filenames stay fixed (`plugins/<id>/<id>.py`); when a bundle changes, bump the version in both the manifest and the index, update the README/manifest content, and update the hash together before publishing. Hashing detects accidental or unauthorized byte changes only; it does **not** replace signatures or publisher authentication, which are future work.

---

## Initial plugins

| Plugin | Version | Host scopes / settings | Summary |
|---|---|---|---|
| **Profile Viewer** (`profile_viewer`) | `0.0.1` | `profile.read`; no storage; foreground only (`background_work: false`) | Opens any profile the signed-in account can view, including private mutuals; displays avatar, bio, links, highlights and posts grid. |
| **Set Note** (`set_note`) | `0.0.1` | `notes.create`; local settings storage; foreground only | Shares a note with text, native music search, location, GIF, themes or normal colors, audience and comments. |
| **Euterpe** (`euterpe`) | `0.0.1` | `media.read`, `notes.read`, `notes.create`; exact HTTPS host `lfm.xiffy.nl`; settings storage; **`background_work: true`**; `background_sync_seconds: 300`; no API-key secret | Uses the live device media session when available (event-driven, no network polling). When notification access confirms nothing is playing, writes the idle Note instead of a stale last track. Optional `lastfm_fallback` (off by default) reads the community Last.fm feed at `lfm.xiffy.nl` with only a username — the latest **scrobbled** track, not live now-playing. Updates an Instagram Note with themes, normal `user_led_customization` colors, text/GIF idle fallbacks, optional matching music and a two-minute idle check after local playback stops. The idle GIF choice is persisted only as `gif_media_id`/`is_sticker` so Text + GIF + theme works in automatic idle notes. Background auto-sync is experimental and requires a separate explicit opt-in; auto-sync skips duplicate writes until source/track/text/theme/username changes. |

### Euterpe details

- **Username-only input:** no Last.fm API key or secret field; network access is limited to `lfm.xiffy.nl` through the host text-read action. Euterpe does not scrobble anything to Last.fm; the optional `lastfm_fallback` (off by default) reads the public recent-tracks feed to display the latest scrobbled track only when live device now-playing access is unavailable. Live now-playing comes only from the device media session; the community feed has no now-playing field, so scrobbles can appear after they finish (a documented limitation). With notification access granted and nothing playing, Euterpe writes the idle Note and does not poll Last.fm.
- **Background behaviour (experimental):** declares `background_work: true` and `background_sync_seconds: 300`. Background auto-sync is a separate explicit opt-in in the app; local media changes trigger immediate updates through the host, while the manifest interval is only the last-resort default base when no `poll_minutes` setting is present; the user's persisted `poll_minutes` (default 5 min) overrides the Last.fm fallback base. The host adaptively backs off fallback polls (doubling up to 12× the base — 1 hour for the default 5-minute base) when runs are skipped/no-track/failed and resets on a real update or a playing local-media event; no network poll happens while local media metadata is available. When local playback stops, the host waits two minutes before an idle check. A foreground service with a notification keeps eligible background updates alive while Aetherion is not in the foreground; on Android 15+ the dataSync service stops cleanly at the system timeout and restarts on the next foreground interaction. After the idle check the host resumes fallback polling and Euterpe ignores the stale recent local scrobble until a different track appears. `_auto_sync` avoids rewriting the Note until source/track/text/theme/username changes; the idle GIF is persisted as a non-sensitive config value for automatic idle notes (missing GIF still falls back to text); only `gif_media_id`/`is_sticker` are stored (no preview/title).
- **Note options:** text template with `{title}`, `{artist}`, `{album}`; optional matching Instagram music attachment; themes (animated presets) or normal colors (`user_led_customization`); text/GIF idle fallbacks in Text, GIF, Text + GIF, and theme combinations; Friends/Close Friends visibility; comments toggle.
- **Idle-text variables:** `idle_text` supports the last-listened variables below. "Last listened" is persisted across plugin runs and app restarts via plugin-scoped `sdk.misc.memory_save`/`sdk.misc.memory_retrieve` (existing storage scope, capped, never logged). It updates when Euterpe observes a playing device track (observation time), uses the host's `media.now_playing` `last_played_at_ms` when local playback stops (actual stop time rather than track start), and uses the Last.fm feed `<pubDate>` when a recent track is found, else the current time. Unknown/no recorded timestamp renders `never`; text is recomputed on each run so auto-sync updates the Note when the rendered text changes.

- **Configurable fallback polling:** `poll_minutes` (1 / 5 / 10 / 15 / 30 / 60 min dropdown, default **5 min**) controls only the Last.fm fallback network polling interval when live now-playing is unavailable and background auto-sync is opted in. The host reads the persisted setting as the fallback base interval, clamps it to 60–3600 seconds, and preserves adaptive exponential backoff (up to 12× base); the manifest's `background_sync_seconds: 300` stays the default base and consent-signature input. Local now-playing remains event-driven with **zero network polling**.
| Variable | Examples | Meaning |
|---|---|---|
| `{last_listened_hm}` | `2 hours 15 mins`, `45 mins`, `1 hour 1 min`, `1 min` | Hours + minutes since last listened (singular-aware; under one hour shows minutes only). Unknown/no recorded timestamp → `never`. |
| `{last_listened_mins}` | `135 mins`, `60 mins`, `1 min` | Total whole minutes since last listened. Unknown/no recorded timestamp → `never`. |
| `{last_listened_at}` | `3 dec at 4:54 AM`, `3 dec at 12:05 AM`, `3 dec at 12:07 PM` | Wall-clock last-listened day/month + 12-hour local time (`h:mm AM/PM`, uppercase; zero-padded minutes). Unknown/no recorded timestamp → `never`. |
| `{last_listened_at_24}` | `3 dec at 16:54`, `3 dec at 00:05`, `3 dec at 12:07` | Wall-clock last-listened day/month + 24-hour local time (`HH:MM`, zero-padded 00–23). Unknown/no recorded timestamp → `never`. |

- **Confirmations:** manual runs ask for confirmation because they replace the current Note.

Plugin folders under `plugins/<id>/` contain the bundle mirroring the corresponding Aetherion SDK example plugin plus Hub-authoritative `README.md` and `manifest.json` metadata maintained in this repository. Bundle changes should originate in the SDK examples, be reviewed together, and then be published here with matching manifest/index version and hash; README/manifest copy is edited here directly. The app metadata sync downloads only `plugins/index.json`, manifests and READMEs — never `.py` bundles.

---

## Trust labels and what "Reviewed" means

| Label | Source | Meaning |
|---|---|---|
| **Reviewed** | This repository's authoritative manifest + matching bundle hash | The plugin version is listed in the Hub registry with a curated manifest and matching bundle hash. It is a curation/listing label, **not** a security guarantee or formal audit. |
| **Included** | Future app-owned manifest in `aetherion-app` | Only if an app-owned plugin ships with the app (none are included in v0.0.1). |
| **Unofficial — at your own risk** | Local custom `.py` file | No authoritative Hub manifest; metadata/scopes come only from what the user explicitly consents to. |

Current status: the app's Hub tab lists **Reviewed** entries from the bundled/synced Hub metadata snapshot; all three v0.0.1 plugins (Profile Viewer, Set Note, Euterpe) start **not installed / available in Hub**. A plugin cannot earn the label by editing its own Python constants because the app only accepts a manifest from the authoritative Hub metadata matching the checks above. Signature/allowlist verification remains future work. A `.py` bundle is downloaded/installed only from a Hub plugin page via explicit Install and the 10-second warning/consent, after manifest SHA-256 and static permission verification; metadata sync never downloads `.py` bundles.

## Contributing and review

The Hub is maintained as a curated repository for the Aetherion PoC:

1. Propose plugin changes with the bundle source and any SDK example update first. Do not put trusted metadata, credentials, secrets or local paths in bundles.
2. Add or update the manifest under `plugins/<id>/manifest.json` with the new version, exact scopes, confirmation copy and publisher. `publisher` is both the display name and the unique publisher ID: the existing publisher `Animesh Varma` stays; future/new publishers must use a unique publisher ID.
3. Place the bundle at `plugins/<id>/<id>.py` and compute its SHA-256.
4. Add the matching entry to `plugins/index.json`; ensure registry, manifest and bundle hashes agree.
5. Run the Aetherion app/SDK tests covering plugin contracts and manifests before requesting review.
6. Review is manual and best-effort: the maintainer checks plugin behaviour, declared scopes, permissions, copy and hashes. Review is not a legal or security certification, and no signature/allowlist process exists yet.
7. Keep Hub content within the **GPL-3.0-or-later** license terms and do not add credentials, secrets, private data, or third-party assets without compatible terms. Contributions are accepted **inbound=outbound** under GPL-3.0-or-later (same terms as the project, no CLA or copyright assignment); sign off commits with the Developer Certificate of Origin (`Signed-off-by:`) and keep contributor copyright. Future relicensing would require contributor permission.

---

## Licensing

Copyright (C) 2026 Animesh Varma.

The Aetherion Hub repository, bundled plugin bundles, and mirrored Aetherion SDK examples are
licensed under the **GNU General Public License v3.0 or later (GPL-3.0-or-later)** (see
`LICENSE`). If you distribute them or derivatives, you must provide the corresponding source
under GPL-3.0-or-later and keep copyright/license notices; the content comes with no warranty.
See <https://www.gnu.org/licenses/gpl-3.0.html>.

Contributions are accepted **inbound=outbound** under GPL-3.0-or-later (same terms as the
project); no copyright assignment or CLA is required. Contributors retain copyright in their
contributions, and commits should carry a Developer Certificate of Origin `Signed-off-by:`
line. Any future relicensing would require contributor permission.

---

## Disclaimer

Aetherion is an independent, early-stage security-research/proof-of-concept project for local-first automation on devices and accounts you control. It is not affiliated with, authorized by, or endorsed by Meta Platforms, Inc. or Instagram. Protocol behaviour may change and platform terms/account risk apply. Use test accounts and comply with applicable terms.

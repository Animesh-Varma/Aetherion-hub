# Euterpe

**Plugin ID:** `euterpe` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Share what you are listening to as a Note, with optional matched music, or switch to an idle Note when nothing is playing. Supports themes, normal colors, idle text + GIF combinations and a best-effort Last.fm fallback. Idle notes never attach music.

## Setup

Open **Plugins → Installed → Euterpe → Settings**:

- **Music apps** (`music_apps`, default none): select the music apps allowed to provide local now-playing (installed and observed apps with package names are listed). Local media from unselected apps is ignored. If no apps are selected, Euterpe uses the Last.fm fallback.
- **Note text** (`playing_text`, default `Currently listening to {title} — {artist}`): supports `{title}`, `{artist}` and `{album}`. Newlines are preserved.
- **Attach music** (`attach_music`, default on): when a track is found, searches the music catalog by title and artist and attaches the closest match to the Note. Matching is approximate and may attach an unintended or close match; turn this off to keep the Note text only. Idle notes never attach music.
- **Idle** (`idle_mode`): note shown when nothing is playing: `Text`, `GIF`, `Text + GIF`, `Text + theme`, `GIF + theme` or `Text + GIF + theme`.
- **Idle text** (`idle_text`, default two lines: `Not listening to anything right now` followed by `Last listened at {last_listened_at}`): supports these last-listened variables:
  - `{last_listened_hm}` — hours + minutes since last listened, e.g. `2 hours 15 mins`, `45 mins`.
  - `{last_listened_mins}` — total whole minutes, e.g. `135 mins`.
  - `{last_listened_at}` — 12-hour local time, e.g. `3 dec 4:54 AM`.
  - `{last_listened_at_24}` — 24-hour local time, e.g. `3 dec 16:54`.
  - Unknown timestamps render `never`. Newlines are preserved.
- **Last.fm username**: required when the Last.fm fallback is used. Reads the public community feed at `lfm.xiffy.nl` with only a username; no API key or secret.
- **Use Last.fm fallback** (`lastfm_fallback`): **on by default**. When no selected music app is playing, Euterpe reads the feed best-effort: the live now-playing row if present (first item without `pubDate`), otherwise the latest scrobbled track. Lookups are throttled (at least 8 seconds between requests). The feed is a volunteer community service and may lag or go offline.
- **Theme / color**, **Idle GIF**, **Share with** and **Allow comments**. The idle GIF choice is stored only as a non-sensitive `gif_media_id` / `is_sticker` config value; per-note pickers stay ephemeral.
- **Last.fm fallback polling interval** (`poll_minutes`, default `5 min`; options 1–60 min): applies only to fallback network polling when background auto-sync is opted in. The host clamps it to 60–3600 seconds and preserves adaptive backoff. Selected-app local now-playing remains event-driven.

Local now-playing comes from the selected app's media session when notification access is granted, with no network wait. Tap **Open** on the notification-access card in settings if needed. Automatic song changes update immediately; after selected playback stops the host waits two minutes before switching to the idle Note. If no selected app is playing, the Last.fm fallback runs with throttled best-effort now-playing lookup.

Background auto-sync is **experimental** and requires a separate explicit opt-in in the consent sheet or plugin settings: Aetherion keeps a foreground service and notification while it runs, and Android background/battery limits still apply. The manifest default base interval is `300s`; immediate local media changes still trigger updates.

## Permissions

- `media.read` and `notes.create` — read selected now-playing and update your Note.
- `notes.read` — search the music catalog for a matching song when attaching music.
- Network host `lfm.xiffy.nl` only (fallback text feed).
- Local settings storage and plugin-scoped last-listened timestamp memory (never logged).
- `background_work: true`; `background_sync_seconds: 300`; `no_step: false` (host prepares native actions automatically).

## Notes and limits

- Notification access is required for local selected-app now-playing detection.
- The `lfm.xiffy.nl` community feed is not an official Last.fm API, may change or go offline, lists scrobbled tracks after they finish, and only shows live now-playing when the user's scrobbler sends now-playing updates; it may lag or linger. No API keys or bot-challenge bypass are used.
- Music matching is approximate and may attach an unintended or close match; disable **Attach music** for text-only Notes. Idle notes never attach music.
- Background freshness depends on Android foreground-service and battery rules.
- Plugins run in a restricted in-process Python sandbox (AST/runtime allowlists), not OS-process isolation.

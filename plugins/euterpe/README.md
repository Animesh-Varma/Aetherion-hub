# Euterpe

**Plugin ID:** `euterpe` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Share what you are listening to as an Instagram Note, or switch to an idle Note when nothing is playing. Supports themes, normal colors, idle text + GIF combinations, optional matching music and an optional Last.fm recent-scrobbles fallback.

## Setup

Open **Plugins → Installed → Euterpe → Settings**:

- **Note text** (`playing_text`, default `Currently listening to {title} — {artist}`): supports `{title}`, `{artist}` and `{album}`. Newlines are preserved.
- **Idle** (`idle_mode`): note shown when nothing is playing: `Text`, `GIF`, `Text + GIF`, `Text + theme`, `GIF + theme` or `Text + GIF + theme`.
- **Idle text** (`idle_text`, default `Not listening to anything right now`): supports these last-listened variables:
  - `{last_listened_hm}` — hours + minutes since last listened, e.g. `2 hours 15 mins`, `45 mins`.
  - `{last_listened_mins}` — total whole minutes, e.g. `135 mins`.
  - `{last_listened_at}` — 12-hour local time, e.g. `3 dec 4:54 AM`.
  - `{last_listened_at_24}` — 24-hour local time, e.g. `3 dec 16:54`.
  - Unknown timestamps render `never`. Newlines are preserved; for example `Not listening to anything right now` followed by `Last listened at {last_listened_at}`.
- **Last.fm username**: required only if the optional fallback is used. It reads the public community feed at `lfm.xiffy.nl` with only a username; no API key or secret.
- **Last.fm recent-scrobbles fallback**: off by default. When enabled and live device now-playing is unavailable, the feed shows the latest scrobbled track, not live now-playing.
- **Theme / color**, **Idle GIF**, **Attach matching song**, **Share with** and **Allow comments**. The idle GIF choice is stored only as a non-sensitive `gif_media_id` / `is_sticker` config value; per-note pickers stay ephemeral.
- **Last.fm fallback polling interval** (`poll_minutes`, default `5 min`; options 1–60 min): applies only to fallback network polling when background auto-sync is opted in. The host clamps it to 60–3600 seconds and preserves adaptive backoff. Local now-playing remains event-driven with no network polling.

Live now-playing comes from the device media session when notification access is granted. Tap **Open** on the notification-access card in settings if needed. Playback events update the Note immediately; after playback stops the host waits two minutes before switching to the idle Note.

Background auto-sync is **experimental** and requires a separate explicit opt-in in the consent sheet or plugin settings: Aetherion keeps a foreground service and notification while it runs, and Android background/battery limits still apply. The manifest default base interval is `300s`; immediate local media changes still trigger updates.

## Permissions

- `media.read`, `notes.read`, `notes.create` — read now-playing/Notes and update your Note.
- Network host `lfm.xiffy.nl` only (fallback text feed).
- Local settings storage and plugin-scoped last-listened timestamp memory (never logged).
- `background_work: true`; `background_sync_seconds: 300`; `no_step: false` (host prepares native actions automatically).

## Notes and limits

- Notification access is required for local now-playing detection.
- The optional `lfm.xiffy.nl` community feed is not an official Last.fm API, may change or go offline, and lists scrobbled tracks after they finish. Live now-playing comes from the device media session.
- Background freshness depends on Android foreground-service and battery rules.
- In-process plugins are not sandboxed. **Reviewed** means listed in the Aetherion Hub and reviewed by Aetherion maintainers; it is not a security audit.

Contact: <animesh_varma@protonmail.com>

Aetherion is an independent project, not affiliated with or endorsed by Meta Platforms, Inc. or Instagram.

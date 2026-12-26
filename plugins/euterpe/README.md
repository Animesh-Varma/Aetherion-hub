# Euterpe

**Plugin ID:** `euterpe` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Euterpe — named for the Greek Muse of music and lyric poetry — shares what you are listening to as an Instagram Note. It supports a text template, optional matching Instagram music attachment, animated themes or normal colors, and idle text/GIF fallbacks (including text + GIF together).

## Listening source

Live now-playing comes from the device media session when notification access is granted (event-driven, no network polling). When notification access confirms nothing is playing, Euterpe writes the idle Note instead of showing a stale last-listened track. The optional `lastfm_fallback` setting is **off by default**; when enabled and device media access is unavailable it asks only for a Last.fm username and reads the public community recent-tracks RSS feed at `lfm.xiffy.nl` through the host's allowlisted text fetch (no API key or secret). That feed has no now-playing field and lists the latest **scrobbled** track, so fallback updates appear only after Last.fm scrobbles (a documented limitation); official Last.fm API reads now require Pro.

## Permissions and background behaviour

- `notes.read` — reserved for Notes reads used during matching/preparation.
- `notes.create` — update the signed-in account's Note.
- `media.read` — read the device's current media session (when notification access is granted) for immediate now-playing text.
- Network host `lfm.xiffy.nl` only.
- Settings storage; no API-key secret.
- `background_work: true` and `background_sync_seconds: 300` (5 minutes) as the base Last.fm fallback interval. Background auto-sync is experimental and requires a separate explicit opt-in in the app; the host applies adaptive exponential backoff (up to 12× the base, 1 hour) when idle/skipped and resets on a real update or local media event. Local media changes trigger updates immediately; after local playback stops the host waits two minutes before checking and switching to the idle note; fallback then resumes but ignores the stale recent local scrobble until a different track appears. Duplicate auto-sync Note writes are suppressed until the track, text, style, username, or playback source changes. The idle GIF choice is stored only as `gif_media_id`/`is_sticker` (no title/preview URL) so Text + GIF + theme works in automatic idle notes (`set_note` per-note pickers remain ephemeral; music/location pickers are never persisted).
- `no_step: false` — the host performs its automatic native preparation before relevant SDK actions.

## Files

- `manifest.json` — authoritative Hub manifest.
- `euterpe.py` — plugin bundle (downloaded only on explicit install after the 10-second warning/consent; never by metadata sync).

## Limitations

The optional fallback feed (`lfm.xiffy.nl`) is not an official Last.fm API, is off by default, may change or go offline, and reports the latest scrobbled track rather than live now-playing. With notification access and nothing playing, Euterpe stays idle without polling Last.fm. Euterpe's background auto-sync is experimental; freshness depends on the host's notification-access/background service support on the device, and battery optimizations/Android 15+ foreground-service limits can stop it. In-process plugins are not sandboxed.

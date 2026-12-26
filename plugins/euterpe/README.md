# Euterpe

**Plugin ID:** `euterpe` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Euterpe — named for the Greek Muse of music and lyric poetry — shares what you are listening to as an Instagram Note. It supports a text template, optional matching Instagram music attachment, animated themes or normal colors, and idle text/GIF fallbacks (including text + GIF together).

## Listening source

Because Last.fm now requires Pro to create API keys and for read API methods, Euterpe asks only for a Last.fm username and reads the public community Last.fm RSS feed at `lfm.xiffy.nl` through the host's allowlisted text fetch. No API key or secret is stored. When local now-playing information is available it is used first, avoiding network polling and showing a track before Last.fm scrobbles it.

## Permissions and background behaviour

- `notes.read` — reserved for Notes reads used during matching/preparation.
- `notes.create` — update the signed-in account's Note.
- `media.read` — read the device's current media session (when notification access is granted) for immediate now-playing text.
- Network host `lfm.xiffy.nl` only.
- Settings storage; no API-key secret.
- `background_work: true` and `background_sync_seconds: 60` as a low-frequency Last.fm fallback; local media changes trigger updates immediately. After local playback stops, the host waits two minutes before checking and switching to the idle note; fallback then resumes but ignores the stale recent local scrobble until a different track appears. Duplicate auto-sync Note writes are suppressed until the track, text, style, username, or playback source changes.
- `no_step: false` — the host performs its automatic native preparation before relevant SDK actions.

## Files

- `manifest.json` — authoritative Hub manifest.
- `euterpe.py` — plugin bundle (not downloaded by app metadata sync).

## Limitations

The community feed is not an official Last.fm API and may change or go offline. In-process plugins are not sandboxed. Background freshness depends on the host's notification-access/background service support on the device.

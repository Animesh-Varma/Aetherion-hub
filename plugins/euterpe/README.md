# Euterpe

**Plugin ID:** `euterpe` · **Version:** `1.0.0` · **Publisher:** Animesh Varma

Share what you're listening to as your Instagram Note, with optional matched music, and switch to an idle Instagram Note when nothing is playing. Themes, colours, idle text with or without a GIF, and a best-effort Last.fm fallback are all included. A live Last.fm now-playing row can count as playing; recent scrobbles only update the last-listened time shown on the idle Note and are never shown as currently playing. Idle Notes never attach music.

## Setup

Open **Plugins → Installed → Euterpe → Settings**:

- **Music apps** (`music_apps`, default none): pick which music apps are allowed to tell Euterpe what's playing. Media from apps you don't select is ignored. With no apps selected, Euterpe uses the Last.fm fallback.
- **Note text** (`playing_text`, default `Currently listening to {title} — {artist}`): supports `{title}`, `{artist}` and `{album}`. Line breaks are kept. A recent Last.fm scrobble is not a playing track and only updates the idle Note's last-listened time.
- **Attach music** (`attach_music`, default on): when a track is found, Euterpe searches the music catalogue by title and artist and attaches the closest match to your Note. Matching is approximate and can attach a close but wrong song — turn this off if you want text only.
- **Idle** (`idle_mode`): what shows when nothing is playing — `Text`, `GIF`, `Text + GIF`, `Text + theme`, `GIF + theme` or `Text + GIF + theme`.
- **Idle text** (`idle_text`, default two lines: `Not listening to anything right now`, then `Last listened at {last_listened_at}`): supports `{last_listened_hm}` (`2 hours 15 mins`, `45 mins`), `{last_listened_mins}` (`135 mins`), `{last_listened_at}` (`3 dec 4:54 AM`) and `{last_listened_at_24}` (`3 dec 16:54`). Unknown timestamps show `never`. Recent Last.fm scrobbles update this timestamp too. Line breaks are kept.
- **Last.fm username**: needed for the Last.fm fallback. Only your username is sent to the public community feed at `lfm.xiffy.nl` — no API key or secret. Live now-playing rows have no `pubDate`; recent scrobbles have a `pubDate` and only update the idle Note's last-listened time.
- **Use Last.fm fallback** (`lastfm_fallback`, default on): when no selected music app is playing, Euterpe checks the feed best-effort for a live now-playing row (no `pubDate`). If the feed only has recent scrobbles (with `pubDate`), the latest one updates the last-listened time for the idle Note and is never shown as currently playing or used to attach music. Lookups are throttled to at least 8 seconds apart. The feed is run by a volunteer and can lag or go offline.
- **Theme/colour**, **Idle GIF**, **Share with** and **Allow comments**. The idle GIF is stored only as a non-sensitive `gif_media_id` / `is_sticker` value; music and location picks are never saved.
- **Last.fm polling interval** (`poll_minutes`, default `5 min`, choices 1–60): only affects fallback network polling when you opt in to background auto-sync. The host clamps it to 60–3600 seconds and adds backoff. Local now-playing from a selected app stays event-driven.

Local now-playing comes from the selected app's media session (Euterpe needs notification access; tap **Open** on the notification-access card in settings if prompted). It doesn't wait on the network, and song changes update right away. When playback stops, Euterpe waits two minutes before switching to the idle Note. A cold auto-sync tick with music apps selected does not replace the existing Note with an idle Note until playback has actually been observed (or you run **Update note** yourself). Plugin logs include the track title/artist when a note updates and the selected app package for local now-playing so you can see what triggered a change; usernames and IDs are never logged.

Background auto-sync is **experimental** and needs its own explicit opt-in in the consent sheet or plugin settings. Aetherion shows a foreground notification while it runs, and Android's background and battery limits still apply. The default base interval is `300s`; immediate local media changes still trigger updates.

## Permissions

- `media.read` and `notes.create` — read selected now-playing and update your Note.
- `notes.read` — search the music catalogue for a matching song when attaching music.
- Network host `lfm.xiffy.nl` only (the fallback text feed).
- Local settings storage and plugin-scoped last-listened timestamp memory (never logged).
- `background_work: true`; `background_sync_seconds: 300`; `no_step: false` (host prepares native actions automatically).

## Notes and limits

- Notification access is required for local now-playing from selected apps.
- `lfm.xiffy.nl` is a community feed, not an official Last.fm API. It may change or go offline, it lists scrobbled tracks after they finish, and it only shows live now-playing when your scrobbler sends now-playing updates. Recent scrobbles update the idle Note's last-listened time only; they are never treated as currently playing or attached as music. No API keys are stored.
- Music matching is approximate and can attach the wrong song; turn **Attach music** off for text-only Notes. Idle Notes never attach music.
- Background freshness depends on Android foreground-service and battery rules.
- Plugins run in a restricted in-process Python sandbox (AST/runtime allowlists), not OS-process isolation.

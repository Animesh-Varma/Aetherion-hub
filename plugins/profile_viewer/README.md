# Profile Viewer

**Plugin ID:** `profile_viewer` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Open an Instagram profile inside Aetherion, including profiles that are only visible to mutual followers. Enter a username without `@` and the plugin asks the host for the profile view; the app renders the avatar, bio, links, highlights and posts grid.

## Permissions

- `profile.read` — read the profile you requested.
- Foreground only (`background_work: false`).
- No network hosts beyond the host app's own Instagram session, no persistent settings or secrets.

## Files

- `manifest.json` — authoritative Hub manifest.
- `profile_viewer.py` — plugin bundle (not downloaded by app metadata sync).

## Limitations

Private profiles remain subject to Instagram's visibility rules; the app does not bypass permissions. Unofficial/custom copies run in-process in the app's Python runtime and are not sandboxed.

# Profile Viewer

**Plugin ID:** `profile_viewer` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Open an Instagram profile inside Aetherion. You get the avatar, bio, links, highlights and posts grid of any profile your signed-in account can see — including private accounts you follow mutually.

## Setup

Open **Plugins → Installed → Profile Viewer → Settings**, type a username (without the `@`) and tap **Open profile**. The profile opens in the app's viewer; Back takes you back to the plugin settings.

## Permissions

- `profile.read` — read the profile you asked for.
- Runs in the foreground only (`background_work: false`).
- No external network hosts, local storage or secrets.

## Notes and limits

- Profile access follows your account's normal visibility rules. The plugin doesn't bypass anything, and only returns profiles your signed-in account can already view.
- Plugins run in a restricted in-process Python sandbox (AST/runtime allowlists), not OS-process isolation.

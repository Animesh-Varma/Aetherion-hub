# Profile Viewer

**Plugin ID:** `profile_viewer` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Open an Instagram profile inside Aetherion — including private profiles visible to a mutual follower — with avatar, bio, links, highlights and posts grid.

## Setup

Open **Plugins → Installed → Profile Viewer → Settings**, enter an Instagram username (without `@`) and tap **Open profile**. The profile opens in the app's viewer; Back returns to the plugin settings.

## Permissions

- `profile.read` — read the profile you requested.
- Foreground only (`background_work: false`).
- No external network hosts, local settings storage or secrets.

## Notes and limits

- Private profiles remain subject to Instagram's visibility rules; the plugin does not bypass permissions.
- Only profiles your signed-in account can view are returned.
- Plugins run in a restricted in-process Python sandbox (AST/runtime allowlists), not OS-process isolation. **Reviewed** means listed in the Aetherion Hub and reviewed by Aetherion maintainers; it is not a security audit.

Contact: <animesh_varma@protonmail.com>

Aetherion is an independent project, not affiliated with or endorsed by Meta Platforms, Inc. or Instagram.

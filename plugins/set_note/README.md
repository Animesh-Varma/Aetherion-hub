# Set Note

**Plugin ID:** `set_note` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Compose and share an Instagram Note with multi-line text, music, location, a GIF, an animated theme or normal color, audience and comments options.

## Setup

Open **Plugins → Installed → Set Note → Settings**:

- Write a note (line breaks are preserved) or leave the text empty when attaching music, a location or a GIF.
- Pick at most one attachment: music (suggestions or live search), a location search result or a GIF.
- Choose a theme or color swatch, share with **Friends** or **Close friends**, and allow or disable comments.
- Tap **Share note**, confirm, and the host prepares the native composer before sending the note.

`visibility` and `comments_enabled` are saved for the next run. Music, location and GIF pickers are ephemeral and never persisted.

## Permissions

- `notes.create` — replace the signed-in account's current Note.
- Local settings storage for saved options.
- Foreground only (`background_work: false`).
- No external network hosts or stored secrets.

## Notes and limits

- Sharing a note replaces your current Note; the host asks for confirmation before the write.
- Per-note pickers are one-shot; pick them again for each note.
- Plugins run in a restricted in-process Python sandbox (AST/runtime allowlists), not OS-process isolation. **Reviewed** means listed in the Aetherion Hub and reviewed by Aetherion maintainers; it is not a security audit.

Contact: <animesh_varma@protonmail.com>

Aetherion is an independent project, not affiliated with or endorsed by Meta Platforms, Inc. or Instagram.

# Set Note

**Plugin ID:** `set_note` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Write and share an Instagram Note from one screen: multi-line text, music, a location, a GIF, an animated theme or a plain colour, plus who can see it and whether comments are on.

## Setup

Open **Plugins → Installed → Set Note → Settings**:

- Write your note (line breaks are kept), or leave the text empty if you're only attaching music, a location or a GIF.
- Pick at most one attachment: music (suggestions or live search), a location from search, or a GIF.
- Choose a theme or colour, who it's shared with (**Friends** or **Close friends**), and whether comments are allowed.
- Tap **Share note**, confirm, and Aetherion sends it through the Instagram composer.

Your audience and comment choices are remembered for next time. Music, location and GIF picks are one-shot and never saved.

## Permissions

- `notes.create` — replace your signed-in account's current Note.
- Local storage for saved options.
- Runs in the foreground only (`background_work: false`).
- No external network hosts or stored secrets.

## Notes and limits

- Sharing a note replaces your current Note, so Aetherion asks for confirmation before writing it.
- Plugins run in a restricted in-process Python sandbox (AST/runtime allowlists), not OS-process isolation.

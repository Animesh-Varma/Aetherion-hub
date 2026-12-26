# Set Note

**Plugin ID:** `set_note` · **Version:** `0.0.1` · **Publisher:** Animesh Varma

Compose and share an Instagram Note with text, music search, location search, a GIF, animated themes or normal colors, audience selection, and comments.

## Permissions

- `notes.create` — replace the signed-in account's current Note.
- Local settings storage; last selected options are saved.
- Foreground only (`background_work: false`).
- No direct external network hosts or stored secrets.

## Files

- `manifest.json` — authoritative Hub manifest.
- `set_note.py` — plugin bundle (not downloaded by app metadata sync).

## Notes

The host performs the native composer preparation automatically before a note is created and asks for confirmation. Pickers such as music, location and GIF are ephemeral and are not persisted between runs.

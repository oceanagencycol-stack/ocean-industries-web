# Faro centered entry — 2026-12-11

Based on 59bdc5e, preview only. Adds a local full-scene translucent overlay, central play, bottom-right skip above the contact dock, localized duration and error feedback. Covered content is inert until playback succeeds; keyboard Escape skips when focus is in the entry. No backdrop filter, page-wide modal, scroll lock, autoplay, new providers or dependency changes. Existing mobile native playback and explicit WebGL remain intact. Existing primary controls remain for the active demo. Production unchanged.

Final visual polish: softer peripheral scrim, smaller title, quieter button shadow and one brief pulse. Maintain mobile contrast, keyboard focus, bottom-right clearance and all playback behavior. Production release approved by Juan after this refinement; prior production commit 748505996a839232ffc31ab302e0acfb797a8909 retained for rollback.

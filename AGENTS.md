# Agent notes for Keyline

**Grok Build:** your App Builder sandbox contract moved to `.grok/AGENTS.md`.
Read it in full before you build in the Grok sandbox. Other agents skip it: it
describes Grok's sandbox (preview port, `imagine_*` tools, skills), not this
repo's workflow.

The art rules below apply to every agent and every model.

## Art, UI chrome, and assets

Before any change to how Keyline looks — sprites, map pins, facades, UI chrome,
motion, or generated art — read [`docs/ART_DIRECTION.md`](docs/ART_DIRECTION.md)
in full and follow it. That file is the art contract. [`docs/visual-direction.md`](docs/visual-direction.md)
is the older hybrid note and does not override it. The Gemini picture standard
applies to new sprites and scenes; preserve that file's explicit existing-layer
exceptions and newer painted-shop rules.
The four rules under
"How a slice is made" in that file are approved and binding: one mock Ryan
approves before code, no CSS or SVG pieces laid over a painted sprite, inspect
your own 4x close-ups, and one rework round at most. The palette and silhouette
notes stay as that file marks them. Tasks that do not change appearance
(logic, trivia, wallet, tests) are not bound by those palette, pixel, or
silhouette notes.

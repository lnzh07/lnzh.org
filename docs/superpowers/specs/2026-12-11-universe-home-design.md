# Home — a pen-drawn universe

**Date:** 2026-12-11
**Branch:** `feat/universe` (off `origin/main`)
**Status:** Built and shipped

## The ask

Leon wanted the homepage to carry more weight, with gravity at its centre. It should feel
like a universe with galaxies hovering around: each subpage its own galaxy or planet, and
invitations slotted into the space between. Galaxy-ish but not literal. The time and
artifacts pages were to be deleted in the same pass.

## Decisions

- **The core is the weight.** The site's name sits at dead centre over the heaviest ink
  on the page: a scribble wound tight into a blot that unravels into two arms of short
  strokes and dust, like an old observatory sketch of a spiral nebula. It's drawn already
  tipped into a disk (projected in JS so the pen width stays even). It never spins; the
  life is in how it arrives.
- **Each subpage is a body**, labelled with its existing hand-drawn nav word:
  - the world in my head: a small planet with a sprout
  - list: a ringed planet whose rings are the six category colours
  - blog: a small spiral galaxy that turns only while you hover it
  - self: a planet with an orbiting moon
  - archive: a dusty open cluster in muted ink
- **The invitations are the homepage's own sentences**, set beside their bodies. "Like
  things just so? customize your experience" sits under the palette button it opens.
  "Enjoy your stay!" sits at the bottom of the sky.
- **Orbits are computed.** Dotted ellipses pass through the bodies and skip any text, so
  the sky reads as one system rather than scattered stickers.
- **Everything is drawn in `currentColor`** by `assets/js/universe.js`, procedurally but
  seeded. The drawing is the same every visit, and light, dark and nebula all ink it with
  no extra assets.
- **Motion is slow and earned.** Bodies hover, the moon orbits, the sprout sways. On the
  first homepage visit of a session the ink spirals in and the bodies are pulled into
  place, once. Later visits just fade in. Clicking a body falls into it (a zoom into that
  body, then navigation). With reduced motion all of this is off, and links navigate
  normally.
- **Scale follows the window.** Every drawn size is in `--u`, one sky unit (1px at
  1440×900) that shrinks with the tighter side, so the core and bodies keep their spacing.
  Portrait and phone layouts get their own placement: bodies above and below the core,
  and a taller sky that scrolls a little on phones.
- **The homepage has no sidebar nav.** The bodies are the navigation (`role="navigation"`).
  Subpages keep the sidebar; only time and artifacts left it.

## Hand-drawn swap

Any body can take real art the drawn-kit way. Add `has-art` and an absolute `--slot-src`
(plus `--slot-src-dark` if needed) to its `.body-art`, and the generated drawing steps
aside. Guide mode (`g`) outlines the drawn slots.

## Removed

`/time/`, `/writing/` (the "artifacts" nav word) with its editor code, their nav art, and
their nav entries on every page. The museum draft at `/archive/time/` is kept.

## Checking it

`node dev/universe-shots.mjs` (all themes × five sizes, `--full` for whole pages,
`--hover blog`) is the visual loop. `node dev/verify-matrix.mjs` stays the ship gate.

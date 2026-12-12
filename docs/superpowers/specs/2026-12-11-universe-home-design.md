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
  - list: a ringed planet, three rings in ink (firm, fine, dotted)
  - blog: Leon's own cigarette drawing (the clipart from the retired "times i
    cried" post)
  - self: a banded planet with an orbiting moon
  - archive: a page from a star chart, a made-up constellation in muted ink
- **The generated bodies are drawn like a pen, not a vector tool:** wobbly rims
  with a lighter second pass, and hatching on a crescent of shadow that leans
  unevenly, bows, and sometimes overruns the outline. No colour except the
  sprout's leaves. (The first versions had rainbow rings, crater "faces" and
  ruler-straight hatching; Leon found some of them ugly.)
- **The invitations are the homepage's own sentences**, set beside their bodies. "Like
  things just so? customize your experience" sits under the palette button it opens.
  "Enjoy your stay!" sits at the bottom of the sky.
- **Orbits are computed.** Dotted ellipses pass through the bodies, so the sky reads as
  one system rather than scattered stickers.
- **The sky runs right up to the ink.** Bodies are never cut out of the sky with a box
  (that read as each drawing's bounding box). Each body hides what's behind it with its
  own shape: planets with paper fills, hand-drawn art with a silhouette mask. Only words
  are cleared, line by line, plus a paper halo around the drawn names.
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

## Hand-drawn bodies

A body takes real art as an `<img>` in its `.body-art` instead of `data-draw`. Add the
art to theme-toggle's manifest so its `-dark` / `-nebula` siblings swap with the theme.
Then run `tools/make_silhouette.py` on it, which crops the art to its ink, sizes it down,
and writes `<name>-mask.png`. Point a `.body--<name> .body-art::before` rule at that mask
(see the blog's), and paper in the drawing's exact shape hides the sky behind it. Guide
mode (`g`) outlines the generated stand-ins.

## Removed

`/time/`, `/writing/` (the "artifacts" nav word) with its editor code, their nav art, and
their nav entries on every page. The museum draft at `/archive/time/` is kept. Later the
same day: the "times i cried with you" post, its blog card and its title art; its clipart
lives on as the blog's body.

## Checking it

`node dev/universe-shots.mjs` (all themes × five sizes, `--full` for whole pages,
`--hover blog`) is the visual loop. `node dev/verify-matrix.mjs` stays the ship gate.

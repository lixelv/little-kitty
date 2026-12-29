# The cat's animation, better and cheaper: spec and plan

Approved in advance by the user (2026-12-29). Branch `cat-motion`, from 5298868. Three rounds: independent audit, then fixes.

## Goal
Paws answer evenly and at once, no pose jumps whatever interrupts the cat, and less processor at rest and under a moving mouse.

## Constraints
- The rules of CLAUDE.md bind: approved drawings, no new expressions, asleep only the z letters move, one cell at a time, carried only the tail swings. No new dependencies. No mention of Claude as an author. Key presses are never written anywhere.
- Part A must not change a single pixel: frame hashes of the benchmark stay the same.
- Not worth touching (measured): brain, motion and props logic, `worn` on each draw, setTimeout against rAF, the 100 ms tick, layer caching.

## Round 1, part A: cost (audit "perf")
A1. The list of running apps is read only when an enabled trigger mentions `apps`; as `reads_focus`. A trigger that appears gets a fresh list before it is evaluated and must not see "every app closed".
A2. Pointer far from the cat, not carried or grabbed: an event only when the gaze could change, the first one after stillness, and at least one a second. Near the cat nothing changes.
A3. `createPainter` paints with one reused `ImageData` and one `putImageData`. `drawCat` for other contexts stays.
A4. Fire is not computed again between ticks when what it lies on is the same.
Locking the screen (pause the page) is for round 2: it needs its own look at sleep and the clipboard.

## Round 1, part B: motion (audit "motion")
B1. A tap ends on time: the page arms its timer for the tap's end, and a vertical return of one cell takes one frame.
B2. A second press of the same place is seen: up for one frame, then down. Auto-repeat does not do it.
B3. Things change direction from where they are, arriving to leaving and back, without a jump or an empty wait.
B4. Picked up while lying down or dozing, the cat starts from its real height.
B5. Woken while nodding, the head returns a row a frame; the paw still answers at once.
B6. Dozing does not depend on timer jitter.
B7. Getting up and landing do not skip rows.
B8. The first z leaves the head when the cat has lain down.
B9. A very short click still shows the ear (about 100 ms).
B10. The fall at the start accelerates, the same length. The popcorn bucket's step fits the 33 ms frame.

## Round 2 (two audits)
Cost and code: clean, nothing to change. Ruling: no pause on a locked screen. It gains 1-2 % of a core only while locked, and breaks falling asleep and waking to music.

1. The head moves at most a row a drawn frame whatever moves it: brain, parcel, gift, props, midnight, petting that ends under another act. The first fall is the exception. Motion owns the height; an act on the hands starts from the height that was drawn.
2. A paw keeps its key until that key is up or another one is pressed: in rolled typing the paws do not swap on a held key.

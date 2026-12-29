# Coats, films and the clipboard

What the user chose is written in `CLAUDE.md`, "Films and the clipboard". The drawings: `art/skins/chosen.png`, `art/clipboard/chosen-*.gif`. Here is only how to make it. The branch `sound` was merged into `main` on 2026-12-27, the sensors and `media` are already there.

## Coats

- `src/cat/coats.ts`: five coats. Each has its own colours of the outline, fur, eyes, nose, paws and tail, and maps of patches: the head, the body, the back of a lying cat, the tail.
- The patches go onto a sprite at the moment when it is placed, not onto the finished picture. So they move with the head and are seen in all poses: it sits, crouches, hangs, falls, lies down, lies.
- The letters in the cells stay as they were (`f`, `s`, `o`): burning and snow know the fur by them. The colour of a patch lies beside, in a layer of its own.
- `light` of a coloured cat means the theme of the system: the colour of the keyboard and of contrasting things comes from it.
- `color` in `config.json`: `ginger`, `calico`, `siamese`, `ragdoll`, `chinchilla` are added. They are there from the start.
- In the settings the colour is chosen by pictures, on the site it is added to the fitting room.

## Stretching

Take it out of `brain.ts`, `cat-art.ts`, `motion.ts`, the tests and `art/alive`.

## Films

- Events: `video-playing` (any video) and `video-fullscreen`. Both hold on a pause too. `audio-playing` only from sound without a video. `Media::events` in `cat-core` works them out.
- The thing `popcorn`, a new part of the body `face`: it gets along with AirPods and the hat, and headphones are no longer put on by a video.
- The paws lie on the bucket, typing takes them away, the bucket stays. It eats once in 5–16 s, only while the film plays and nobody types. On a pause the glasses are on the forehead.
- While something plays it does not fall asleep. On a pause it falls asleep as usual, and the bucket then goes into the keyboard.

## The clipboard

- `cat-core/src/clip.rs`: by the types of the contents it decides what it is: a file, several files, text or nothing. The marks of password managers: nothing. The contents themselves are not read.
- Once in 100 ms we look at the number of the change. The page learns from `AppState.clip`: the kind, the number, where from (`start`, `copy`, `drop`).
- `src/cat/parcel.ts`: what the cat does with the thing. It flies in, is held, hidden, taken out, stamped in, given away. One slider between the paws and the back, so it can be interrupted at any moment without a jump.
- Dropped on the cat: the contents of the drag are copied to the ordinary clipboard.
- Pulled out of the paws: a real drag begins with what is in the clipboard. Only copying, the original file is not moved.
- The setting "Show the clipboard", on by default.
- Windows: copying, Ctrl+V, files in both directions, text only outwards. Checked only by compiling.

## Checks

- `npm test`, `npx tsc -b`, `cargo test`, `cargo clippy` for the Mac and `--target x86_64-pc-windows-msvc`, the tests and the build of `landing`.
- Frames: all coats in all poses, films, all ways of a thing, without jumps.
- On the Mac: a signed build, copying a file and text, dragging in both directions, a full-screen video, the load at rest.

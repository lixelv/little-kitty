# LittleKitty

The cat of `polycode` as an app for macOS and Windows, on Tauri 2: always on top of the windows, types along with the user and changes clothes by itself.

**Status (2026-12-31):** 0.7.1 is out: fireworks and a disco, no purring, what the user has chosen over what comes by itself, five forms of triggers, links for the Shortcuts app, triggers right at the making of a thing, blue and red buttons, tabs in the editor, and the bugs that testers found (plan: `docs/superpowers/plans/2026-12-31-0.7.1.md`). Before it came 0.7.0: eight languages in the app, on the site and in the documentation, flags beside them, lists that come down for the size and the language, an outline under raised paws, layers, keys in the colour of the burning, triggers that belong to one thing, simple things of the app that can be changed and reset, things for every part of the body. Before it came 0.6.3: the app and the site in English and Russian, the whole repository in English, a button that opens everything at once and a ladder of 28 hours; 0.6.2 (the trigger "Screenshot taken", new emotions, smoother moves, less load, a handier editor), 0.6.1 (screenshots from the desktop) and 0.6.0: triggers of one's own (by a form or in Lua), things of one's own with an editor, `.kitty` files, MCP for Claude Code. The sign with the keyboard layout, the volume bar, the timer, the reminders and the sound of purring were taken out at the user's request; do not bring them back. Spec and plan: `docs/superpowers/plans/2026-12-28-0.6.0.md`, approved in advance. The app builds, is signed and runs on the user's Mac (macOS 27.0.1): the window, dragging, sound and edits of `config.json` are checked. Not checked is all that needs the input permission or the user's hands. On Windows only that the app starts is checked (the step `starts` of the build). Next: the section "What is left to do on the Mac". The user has not yet approved the drawings of the USB stick, the seasons, the mask and the keyboards (they chose the Wi‑Fi sign on 2026-12-28).

"(mine)" marks a decision of the agent that the user did not discuss separately.

The app is called LittleKitty (the user named it on 2026-12-23); before that it was Desktop Cat. The folder, the crate, the certificate and the identifier `com.lixelv.desktop-cat` stayed as they were: the settings and the input permission are tied to the identifier and the certificate, so they must not change.

## Rules of work

- Talk to the user in Russian. Everything in the repository is in English: code, comments, documents, commits, releases (the user's request, 2026-12-29). Other languages are only in the translations and where the app has to understand them: tests keep a list of the files with Russian, see "Eight languages".
- Never mention Claude as an author or a helper: not in commits (no `Co-Authored-By`), not in code, not in descriptions.
- Push and publish nothing without being asked.
- The description of the project lives in this file; keep it current. Create no other `.md` except a plan in `docs/superpowers/plans/` and `README.md` (the user asked for it on 2026-12-27). The README presents the project on GitHub: when the app changes, so does the README.
- Do not change the approved drawing of the cat and its accessories without being asked.
- Never write key presses to a file or a log, not even for debugging. `probe` shows only how many there were. The counter of keys and words from 0.2.0 was cut out completely at the user's request (2026-12-25); do not bring it back.

## What is left to do on the Mac

Needed: Node 20.19+ (or 22.12+), Rust 1.92+ (Tauri 2.13 requires it) and the Xcode Command Line Tools (`xcode-select --install`), macOS 14.2 or newer.

Checked on 2026-12-23:

- `probe`: music in Safari is seen as `com.apple.WebKit.GPU plays` without `listens`, the key tap turns on. `com.apple.CoreSpeech listens` is always there and does not matter: it plays no sound.
- The window: transparent background, layer 499 (it was 1000), the focus stays with the window that had it, the app is of the type `UIElement` (no icon in the Dock). The place is saved and survives a restart.
- Music puts on the `max` headphones; with Safari in `audio.ignore` the hat is worn instead; AirPods and the hat are worn together.
- An edit of `config.json` is seen after a little more than a second; a file with a mistake does not change the cat and is not overwritten.
- Load at rest, a sleeping cat in headphones, together with WebKit: it was 4.3 % of one core and became 2.0–2.4 %, because an equal frame is no longer drawn (`createPainter`). 0.4.0 right after the start takes about 1 % in the app and 0.5 % in the page. A canvas without video acceleration (`willReadFrequently`) gained nothing.
- Input Monitoring survived a rebuild and the renaming: the key tap turns on at once, because the identifier and the certificate are the same.
- Films and the clipboard, 2026-12-27, in a trial build: a full-screen film put on the glasses with popcorn, music the headphones; a copied file appeared in the paws and was hidden, the pointer brought it out. Dragging is checked with real mouse events: text and two files onto the cat, two files and a note out of the paws; what is let go over the cat returns to the paws and does not change the clipboard.
- The certificate `desktop-cat` is in the Login keychain and is not marked as trusted; that is enough for `codesign`.

Left, the user is needed:

1. **Sensors.** `cargo run -p mac-sensors --example probe`: a pause on YouTube (`Paused` after 3 s), Chrome and Spotify, a call (`plays listens`), a notification, AirPods. The user's AirPods Pro 2 are seen as `2024 4c` (checked on 2026-12-25). If a call cannot be told by the processes, go back to the user with options, do not change the behaviour silently.
2. **One AirPod.** In the settings press "Allow" in the AirPods row, allow Bluetooth and take one out: the badge has to change to "left one on" or "right one on", and the cat has to take off the same one. Without the permission both are drawn. If AirPods are not heard while they play, go back to the user.
3. **The window.** The cat is seen over a full-screen Safari and on all desktops. If not, go back to the user.
4. **The live cat.** Typing in another app moves the paws. Hold a key and go to a password field: the paw goes up within a second. Try system shortcuts such as Ctrl+arrow: if macOS keeps the release for itself, the paw sticks. YouTube puts on the headphones in 2–3 s, a call and a notification do not. AirPods are worn without music. Dragging between screens of different density. Unplug an external screen: the cat comes back to a visible one.
5. **The box, burning and the settings.** A real box with a new thing, all four ways of burning from typing, the tiles of the main page, "Open everything at once" in "Advanced": not tried in the app, only on a page with made-up data.
6. **The menu and the settings.** A right click on the cat opens the palette of emotions, with the button "Menu" in it (the menu itself and the settings on a second start are checked, a real click is not). The items of the menu work, the check mark at "Let clicks through" agrees with the settings. Dragging rows (up and down), conditions, colour and exceptions are saved.
7. **Films and the clipboard.** A full-screen film in Safari and Chrome puts on the glasses and popcorn, music the headphones. Copy a file, several files and text, point at the cat's paws, drag out of the paws into Finder and into a text field, drop a file and selected text on the cat. Cmd+V several times in a row.
8. **Emotions.** Drag a sticker into Finder and into Telegram (it has to come as a transparent sticker, not as a file), close with a click elsewhere and with Escape, open at every edge of the screen, with fire and a hat.
9. **New in 0.5.0.** Turn off the network for more than 5 s, plug in a real USB stick and click it, take a screenshot and drag it out, turn on Do Not Disturb, pet the cat in silence, with music and in a call (does the Mac not pull the AirPods away from the phone), an outfit from the menu, `?now=` for midnight and April 1.
10. **New in 0.6.0.** The trigger "An app is open" by the form and one's own in Lua, draw a thing with the mouse, save a `.kitty` file, open it with a double click and drop it on the settings window, connect Claude Code with the command from "Advanced" and ask it to draw a thing.
11. **New in 0.6.3.** Checked on 2026-12-29 in a trial build with a folder of its own: with the system in German the app is in English, in Russian it is in Russian; the language changes at once from the settings and from `config.json`; the menu, the palette and the names of the stickers follow; "Open everything at once" and back. Left: choose a language in the menu itself. Input Monitoring has to survive the update from 0.6.2 by "Update". The permission prompts are in the language of macOS.
12. **New in 0.7.0.** Checked on 2026-12-30 in a trial build with a folder of its own: it starts, the window of the settings and its title change from Japanese to German when `config.json` does. Left: the lists of the size and the language in the real settings window, the flags in the menu "Language", a change of the system's language with a language chosen that is the same as it and with another one, "Open everything at once" (it cannot be taken back: try it with a folder of its own), the permission prompts in the new languages. On Windows the flags and the language of the system are checked only by compiling. Nobody who speaks German, Spanish, French, Japanese, Chinese or Korean has read the translations. Of the triggers of one thing and the changed things: MCP is checked on a real build with a folder of its own (saving, private triggers, a changed scarf and back, refusals of the locked and the complex ones, the new thing on top), the pages of the settings only with made-up data. Left: the same by hand in the real settings, and a `.kitty` file with private triggers.
13. **New in 0.7.1.** Checked on 2026-12-31 in a trial build with an identifier and a folder of its own: it starts, a `config.json` of 0.7.0 is put into the new order and loses `purr`, MCP saves, deletes and tries on, the mask is drawn right. The pages of the settings were looked at only with made-up data, in both themes. Left: a notification in Telegram puts no headphones on, music does; with a chosen hat the Santa hat stays off; the forms with several apps and a date with a time; a new keyboard with a piece and back; the disco and the fireworks from typing.
14. **Triggers from Shortcuts.** Checked on 2026-12-31 in LittleKitty-dev, with links and from the Shortcuts app: on, off, the other way round, several in a row, with the settings open and with the app closed; no app loses the focus. An automation on Do Not Disturb with `toggle` followed the user's switching four times out of four. Left: an open menu while a link comes, and the released app from GitHub, whose links are `littlekitty://`.
15. Go through "Done when" at the bottom, write here what was learned, and update the status.

### Fixed in 0.5.0, not checked by hand

- Cmd, Shift, Ctrl and Alt: whether one is down is told by the bits of the left and the right key in the event, not from memory. To check: hold Cmd, go to a password field, let go, come back and press again.
- Input Monitoring taken away and given back without a restart: the tap is made anew (`stop_input`).
- An icon in the Dock at the start: the mode without an icon is set before `run`, not in `setup`.

## Versions

The open repository: https://github.com/lixelv/little-kitty, main branch `main`. There is no licence, the user has not chosen one.

- Both systems are built by `.github/workflows/build.yml`, for a tag `v*` or by hand; the files are among the results of the run. For a tag it also publishes the release and takes the text from the message of the tag (`git tag -a`). A real macOS signature needs the secrets `MAC_CERTIFICATE` (the `.p12` with the certificate `desktop-cat` in base64) and `MAC_CERTIFICATE_PASSWORD`. Without them the result is called `macos-adhoc`: the signature is ad hoc, and whoever updates loses Input Monitoring. Do not release such a file.
- The version stands in three places, change them together: `package.json`, `src-tauri/tauri.conf.json`, `Cargo.toml` (`workspace.package`). Then `npm install --package-lock-only` and `cargo check`, so that both lock files follow.
- A version is a tag `v0.1.0` on `main` and a release on GitHub with the same name (mine).
- **The Mac machine in GitHub Actions is always `macos-26`, the same as in glasschat. It must not be changed** (the user's request, 2026-12-27). Sometimes GitHub gives none within 15 minutes, and the build fails before it starts: so it was with `xcode-27` and on 2026-12-27 with `macos-26`. Then run the failed part again (`gh run rerun --failed`), do not change the machine. **Only GitHub Actions builds and publishes** (the user's request, 2026-12-29); do not put files from one's own Mac into a release. **The certificate of the releases from 0.6.2 on is `8166be76…` from GitHub's secrets** (the user's decision, 2026-12-29); do not change the secrets; the workflow compares it and publishes nothing with another one. The releases from 0.3.0 to 0.6.1 were built on the user's Mac and signed with another certificate of the same name `desktop-cat`, `6f43705f…`, which is still in the keychain of this Mac. So "Update" from them to 0.6.2 refuses: it is installed by hand once, and Input Monitoring is allowed anew. A build made on this Mac is signed with the old certificate: do not install it over a release, the permission would be lost again.
- First the tag and the release, then `main`: the site is updated from `main`, and its buttons lead to the last release.
- Send commits and tags with the address `133605174+lixelv@users.noreply.github.com`: the git settings have a private mail, and the repository is open (mine).
- The files of a release are always called `LittleKitty.dmg` and `LittleKitty-setup.exe`, without a number: then a link such as `https://github.com/lixelv/little-kitty/releases/latest/download/LittleKitty.dmg` leads to the last version, and the site need not change (mine).

## Why

The user liked the cat in polycode very much and wants to see it all the time, not only in the editor. The app is for themselves and for pleasure.

It is a failure, even if all works technically, when the cat is in the way of work, loads the processor, twitches at every notification or makes one wonder where the key presses go.

## What we make

### The cat and the window

- The drawing and the behaviour come from `polycode/frontend/src/lib/fun` (`cat-art.ts`, `held-keys.ts`, `pet.ts`): the paws hit the keys, the eyes follow the pointer, mouse buttons lower the ears, fast typing sets the cat on fire, after a minute without input it falls asleep. The code is copied, there is no package shared with polycode (mine).
- The window is transparent, without a frame, on top of all windows, on all desktops and over full-screen apps. It does not take the focus, not at the start either (`activate_ignoring_other_apps`), and has no icon in the Dock. `LSUIElement` in `Info.plist` is needed besides `Accessory` in `main.rs`: without it macOS makes an ordinary app of the cat with the first link, and the icon stays in the Dock. Opening a link brings the app that takes it to the front, and with it come the settings, and an open menu closes. So the links are taken by a small app that lives only in the background, `Contents/Helpers/Links.app` (`crates/mac-links`, put together and signed by `src-tauri/links.mjs`), and passed on without the focus; `Info.plist` must not have the scheme.
- The cat can be dragged, the place is remembered. If the screen is gone, it comes back to a visible one (mine).
- The menu by the clock: "Settings", "Outfit", "Language", "Let clicks through", "Quit". The button "Menu" in the palette of emotions opens the same menu, and a second start of the app opens the settings (mine): the icon by the clock is easy to miss, there was no other way in, and the user could not get into the settings. Without "Let clicks through" the rectangle of the window catches clicks as a whole, transparent places included.
- Colour: by the system's theme, always black or always white, or one of five coats (below). The fur of the black cat is dark grey, `#2e2e2e` with the shade `#1f1f1f`: the user asked for greyer and chose this one of three. Whether `#2e2e2e` is in the palette of the site is not checked.
- **Coats** (the user's request, approved on 2026-12-27): ginger, calico, Siamese, ragdoll and British chinchilla, there from the start. `src/cat/coats.ts`: inks and maps of patches; the patches move with the head and are seen in all poses. The letters in the cells stay the same, burning knows the fur by them. The keyboard and the contrasting things of a coloured cat follow the theme of the system. Their colours are partly outside the palette of the site (mine).
- Joy and fright of polycode are not used.
- **Layers**, from back to front (the user's request, 2026-12-30): burning, the cat, the things, the keyboard, the paws. So the outline of the cat and a thing never cover the outline of the keyboard, and burning is behind the outline too.
- **The paws** are sprites of their own (`PAW` in `cat-art.ts`), not tied to the body: the user chose them from five variants (`.claude/art/alive/paw-variants/1.gif`) and did not like stretching paws. At rest and between presses a paw stands one pixel higher than on a key, and it moves onto the key as a whole. Space is pressed like the upper row, for Ctrl, Alt and Cmd the paw goes down to the lower one. Do not lift them higher, or they float above the keyboard. The paws are drawn last, over any thing and in any pose (the user's request); a test checks it. A paw above the keyboard has an outline below as well, whatever lifted it: a hop, popcorn, petting (the user's request, 2026-12-30).
- **Two keys at once** (the user's request): the last two that are held, each under its own paw. The left paw takes the left key and the right paw the right one, so on one half of the keyboard the second goes over the middle, and the paws do not cross. The cat has 8 keys in a row, and if two neighbours fall on one, the second takes the next (mine). While a key is held its paw does not change until another is pressed. A second press of the same key is seen: the paw goes up for a frame (key repeat does not do that). A short press lasts exactly 130 ms, a short click shows the ear for 100 ms (mine).
- **Smoothness** (the user's request: "all animations should be smooth and pleasant"). Move by one cell at a time; there must be no abrupt change of pose, whatever interrupts the cat: `motion.test.ts` checks it. `brain.ts` says what has to be, `motion.ts` leads there: a paw reaches a key by the next frame (33 ms) and returns more softly, the lids go through half-closed, the tail and the eyes through neighbouring positions. `motion.ts` owns the height of the head: at most one row a frame, whoever moves it, except for the fall at the start. A thing that is no longer to be put on or taken off turns back from where it is now. While something moves we draw every 33 ms, at rest every 100, or else the load grows; once more when a short press ends (`nextDraw`, `brain.due`). `cadence.test.ts` checks the whole chain of the page frame by frame.
- **Things** are put on from above and fly away there, AirPods come from the sides, mittens one by one; first the old is taken off, then the new is put on (mine).
- **At the start** the cat falls onto the keyboard from above (mine).
- **Petting**: move the pointer to and fro over the head (from 20 cells of way; just passing by does not count). The cat closes its eyes, the ear under the hand goes down, the paws knead the keyboard, sometimes a heart flies out. Typing and a click interrupt it. A burning cat can be petted too, and it goes out 5 times faster (the user's request, `SOOTHES` in `brain.ts`). From 0.5.0 to 0.7.0 it was also heard; the sound and its setting are gone at the user's request (2026-12-31), and `purr` in an old `config.json` is read and dropped. The same comes from scrolling with the wheel or two fingers when the pointer is on the cat, and for 0.7 s after it. Scrolling elsewhere does nothing, it does not even wake the cat (the user's request); the system tells only that there was scrolling, at most once in 100 ms.
- **Sleep**: it yawns, nods, lies down smoothly. In sleep nothing moves but the letters z: neither head, nor paw, nor tail, nor back (the user's request). The key Z is not lit by them (the user's request). When woken it only gets up and hops; if it had not lain down yet, it just gets up. While something plays, music or video, it does not fall asleep, and sound wakes a sleeping one (the user's request; the waking is mine). After music it is again a full minute until sleep.
- There is no stretching any more: the user asked to take it out on 2026-12-27, do not bring it back. Add no spare gestures either: the cat follows nobody with its eyes, does not squint, smile, wave or scratch itself.
- **It falls asleep** after 60 s without input by day and after 30 s at night. From 21:00 to 22:00 and from 7:00 to 8:00 the time changes linearly (the user's request), `restAfter` in `brain.ts`. On the site it is always 60 s.
- **Carrying**: while the window is dragged the cat hangs by the scruff, and there is no keyboard. The body and the paws are still, only the tail swings (the user's request). It hangs from the press itself, not from when the window has moved: the page tells of the press with the command `grab`. From deep sleep it first rises by a row a frame and hangs after about 0.2 s; a mere click only wakes it (mine). Let go: a frame of falling with the paws spread, it crouches and straightens up. Rust says that the window is dragged and that it was let go (`carried` in the event `pointer`); no input permission is needed. `grabs` there is the number of the press, so that the page does not take an old answer for a new one.
- **Burning** (the user's request): from fast typing a red or blue flame, snow, ice, a thunderstorm, the Matrix, a disco or fireworks; they are accessories with conditions like the others (the user's request, 2026-12-26), part `fire`: `fire-red`, `fire-blue`, `fire-snow`, `fire-ice`, `fire-storm`, `fire-matrix`, `fire-disco`, `fire-fireworks`. By default snow in winter, a red flame otherwise (the user's request). If none fits, the cat does not burn at all (mine): the kind is passed to `brain.view`, `null` means "nothing". The user chose the drawings by GIFs, the finished ones are in `.claude/art/rewards/burning.gif`. Each kind is a file of its own with one `Effect` of `burning.ts`. It covers only air and the outline, and the cold kinds also fur and eyes; it does not touch the nose, the paws, the keyboard and the things: `burning.test.ts` checks it. The time of an effect goes by ticks of 100 ms: frames between them do not make it faster. One kind follows another only when the former has gone out, and a new one from a box is not seen before the cat has caught it. Snow and ice have no sparks, smoke or fiery eyes. The storm (`storm.ts`): a cloud at the top of the window, rain and violet lightning. The bolts strike one at a time, but once in 2–3 ticks, and each is seen for 7 ticks, so there are two or three on the screen (the user's request, 2026-12-28); the cloud glows only where it struck from, or else all of it would flicker (mine). The Matrix (`matrix.ts`): the code falls behind the cat in two layers, only its eyes turn green, the outline and the fur do not change (the user's request). The disco (`disco.ts`) and the fireworks (`fireworks.ts`) the user chose of four drafts on 2026-12-31 (`.claude/art/burning-2/`). The colours of the flame and the ice are partly outside the palette of the site (mine).
- **Pressed keys take the colour of the burning** (the user's request, 2026-12-30): each kind has its own, orange for the red flame; the colours of the others are mine (`ACTIVE` and `activeOf` in `burning.ts`).
- Never draw square eyes, 2×2 (the user's request).

### Input

- Key presses are read in all apps, which needs the permission Input Monitoring. Without it the cat lives and follows the pointer, the settings show what is missing, and there is a button that leads to the permission.
- Key presses live only in memory and only for the animation. The app does not learn the typed text, only the place of the key.
- The app goes online only for a new version, see "Updates".
- In password fields macOS does not give out keys. The keys that are held are then let go, so that no paw sticks.

### Events

| Event | When it is on | Systems |
|---|---|---|
| `always` | always | all |
| `spring`, `summer`, `autumn` | from March 1, June 1, September 1, three months each | all |
| `focus` | any Do Not Disturb or Focus is on | macOS only |
| `offline` | no network for more than 5 s; goes off when it has been back for 3 s (`Outage`) | all |
| `drive` | a USB stick or a card is in | all |
| `screenshot` | 10 s after a screenshot (the time is mine) | macOS only |
| `new-year` | from December 1 to January 10, as in polycode | all |
| `winter` | from December 1 to the end of February (the bounds are mine) | all |
| `knowledge-day` | September 1, the first day of school in Russia | all |
| `halloween` | October 29, 30 and 31 | all |
| `audio-playing` | some app plays sound for more than 2 s, and it is not a video; goes off after 3 s of silence or pause (the times are mine) | all |
| `video-playing` | a video plays or is paused, in a window too | all |
| `video-fullscreen` | the same, but over the whole screen | all |
| `airpods-connected` | AirPods are connected to this computer, without music too | macOS only |

- Calls do not count: an app that records from the microphone at the same time is skipped.
- **A notification is not music** (the user's request, 2026-12-31: headphones came on from one in Telegram). Whoever sounds counts only when the system names it as the player in Now Playing, or when it keeps the screen on for a video. Where the system does not tell who the player is (`Sensors::tells_player`), it has to sound for 10 s, `LONG` in `audio.rs` (mine).
- The sound is not recorded and not analysed; the app only asks the system who plays now and whether it is paused. So on a Mac a program that plays without showing itself in Now Playing puts no headphones on (mine). For one that shows itself there and should not count there is the list of exceptions `audio.ignore` (mine).
- **One AirPod** (the user's request: "as irl"): only the one that is in the ear is worn. It is on the same side as the user's, as in a mirror (mine). Both are out but connected: the event goes off (mine). This needs the Bluetooth permission, which the button in the AirPods row asks for; without it, and if AirPods have not been heard for 30 s, both are drawn.
- AirPods Max count as ordinary headphones: they look like headphones (mine).

### Sound and video: the contract

The user's request of 2026-12-27. The pages learn what plays on the computer from `AppState.media` (`Media` in `src/rules.ts` and `cat-core/src/sensors.rs`, change them together):

| Field | Values |
|---|---|
| `playback` | `none`, `playing`, `paused` (it played and may go on) |
| `medium` | `sound` (also when unknown) or `video`; on a pause it stays as it was |
| `fullscreen` | the app that plays has a window over the whole screen |

- A film is `medium === "video" && fullscreen`, playing or paused. A video in a window does not count as full screen.
- It changes once a second and with a delay: 2 s after the sound began, 3 s after a pause. A pause can last minutes. How a scene ended is unknown: the pages get neither a title nor the place in the film.
- `Media::events` makes events of it: sound is `audio-playing`, a video `video-playing` and, over the whole screen, also `video-fullscreen`. Headphones are put on only by music (the user's request). On a pause `audio-playing` goes off, and both events of video hold.
- The sensors and `media`: `MediaTracker` in `cat-core/src/audio.rs`; `player.rs`, `player.js` and `screen.rs` in `mac-sensors`, `player.rs` in `win-sensors`. Whoever draws the film only reads `media`.
- A pause of more than 10 minutes counts as the end (mine). What was paused before the cat started is `none`.
- Checked on the Mac on 2026-12-27 with a window of our own on WebKit: sound, video, full screen, pause and going on; Safari on a pause no longer keeps the headphones on. Not checked: Chrome, Spotify, a full-screen YouTube in Safari itself, two screens, Windows (there it only compiles).

### Emotions

The user's request of 2026-12-27: they chose a palette of three variants, asked to make the mushroom of the blown mind lower, and the sticker repeats the cat together with its things and fire.

- A right click on the cat opens the palette beside it: fifteen emotions (five in a row), each on this very cat as it looks now. A sleeping, petted or hanging cat simply sits in the sticker (mine).
- Under the pointer an emotion comes alive, and the cat itself makes the same face. Press and pull, and the sticker goes with the pointer: the file "Kitty Joy.webp", with a Russian name in Russian. The palette does not touch the clipboard, a mere click does nothing (the user's request). So that it can be dragged at once, all fifteen files are written on opening. The button "Sticker" changes a sticker to a GIF (mine).
- It closes with a click elsewhere, with Escape and when a sticker was taken. It does not take the focus.
- "Hug" (the user's request, 2026-12-29: to support a friend, to add after "how are you?"): the cat presses a big heart to itself. "Tea" and "Hooray" are to my taste (mine).
- The user approved all fifteen on 2026-12-29: of three new variants for each (`.claude/art/emotions-2/`) they took "Confused" 2 (scratches the back of its head), "Wink" 1 (a star out of the eye) and "Hooray" 2 (a party horn), and kept the others as they were. **Draw the cat in the stickers only in its own cells, 22×31**: they rejected a large head made of more cells.
- With a thing on the neck the whole face goes up by a pixel, so that the mouth has room: the eyes, the nose, the mouth and the glasses together, or else the eyes would be level with the nose (the user noticed it). What begins at the eyes is marked `face`.
- The drawing in `emotions.ts` is only the face, the paws, what is in them and what flies around; the rest is drawn by `cat-art.ts`. All fits into 22×31 cells. The cloud of the explosion is at most five cells above the ears, and the hat rides on it.
- A sticker is exactly the same frames: `sticker.ts`, 16 pixels a cell. `Appearance` describes what is taken from the cat. `webp.ts` writes one frame as a lossless WebP, 352×512, `gif.ts` all 24 frames of 100 ms.
- Why WebP: Telegram shows any `.webp` as a sticker, with transparency (seen in its sources, `SenderController.swift`). But it is still. A GIF moves, but Telegram makes a video on black of it. Telegram's moving sticker is `.tgs`, and a `.tgs` dropped with the mouse comes, judging by the sources, simply as a file. macOS announces no type of its own for stickers to other programs.
- The files are in `stickers` in the cache of the app and are erased at the start: the program where they were dropped has its own copy.
- The window `palette` is created on the first click and after that only hides. A page in a window without the focus does not hear the pointer itself, so `follow.rs` tells it (the event `hover`).

### What happens on the computer

The user's request of 2026-12-27, all in 0.5.0. How it is made: `props.ts` and `props/`, one thing in the paws at a time, and it never hinders typing; `offline.ts`, `midnight.ts`, `april.ts` separately. The sensors give `drive` in `AppState`.

- **A USB stick** is the thing `usb` (the user's request, 2026-12-28), part `side`, "beside the keyboard", by default from the event `drive`: the cat shows it and puts it by the keyboard, and is frightened if it is pulled out without asking. Click it, and it opens in Finder or Explorer (`open_drive`), the last one if there are several. While it is in, pointing at the paws does not bring out what is in the clipboard: until the first copy, a drop on the cat, a drag out of the paws, or until it is taken out (the user's request, `stick` in `parcel.ts`); by pressing one can take it out of the paws then too (mine). "Always" puts it there for show, there is nothing to open. On Windows it cannot be seen that something is written to it.
- **No network**: the thing `wifi` (the user's request, 2026-12-28), part `top`, by default from the event `offline`. Above the head is a neon Wi‑Fi sign, its arcs go out and it falls askew on the head; a key press jogs it, the network that is back lights it green. The user chose it of four (`.claude/art/offline/`) instead of a dinosaur costume; do not bring the dinosaur back. The sign is behind the cat and covers nothing, in sleep it does not flicker (mine). In the list it is right under AirPods, above the headphones and the holidays, but below what the user has chosen. "Always": it glows blue, goes out without a network, then turns green and blue again (mine). `offline.ts` and `props.ts` bring both things to life and take them out of `wear`; by themselves, in stickers and in the settings, `cat-art.ts` draws them.
- **A screenshot** comes into the paws as a picture. macOS keeps it in the corner for five seconds; the button "No waiting for screenshots" turns that off. Spotlight silently hides from the app the files on the Desktop, in Documents and in Downloads until it has access there, so since 0.6.1 the app opens the folder with screenshots itself, and macOS asks once (`watch_shots` in `state.rs`). Refused: the settings show a row with the button "Allow". This cannot be seen from a terminal, which has access of its own: check with `--example shots` started through `open` as a separate app. On 2026-12-29 the user said that a shot of an area and Cmd+Shift+5 do not come, and an hour later, in the same 0.6.1, all three ways worked; the cause was not found, and the code was not changed for it. Spotlight told of one shot of an area after 1.3 s, and typing hides a shot at once. Picture files in the clipboard are a picture too.
- **Midnight of New Year** and the cat on the ceiling on **April 1**: `?now=2026-12-31T23:59:45` in development.
- **Do Not Disturb** is not told to others by macOS, so `focus.rs` reads the system log (`log stream`). It works only for an administrator and starts only when some thing has this condition. Not checked with a real switch.

### Films and the clipboard

The user chose the drawings on 2026-12-27, they are in `.claude/art/clipboard/chosen-*.gif`. The plan is `docs/superpowers/plans/2026-12-27-skins-cinema-clipboard.md`.

- **Films**: 3D glasses and a red bucket of popcorn are one accessory, `popcorn`, part `face`. By default from a full-screen video (mine), any video can be chosen. It eats with a paw once in 6–17 s, only while the film plays and nobody types; on a pause the glasses are on the forehead. The glasses cover the eyes, the second exception after the scarf. The behaviour is in `cinema.ts`.
- **The clipboard**: one file is a contrasting sheet, several files a folder, text a yellow note. On Cmd+C a file jumps out of the keyboard, several jump out one after another, a note is printed line by line. The cat catches a dragged file in its paws and puts dragged text into a note. The behaviour is in `parcel.ts`.
- After 4 s it hides the thing sideways behind its back completely, nothing is seen outside (the user's request; they asked to take away the edge at the left). Point at the paws, where the thing will appear: it takes it out (the user's request), and one can drag it out of the paws as from Finder. On Cmd+V it takes it out at the side and stamps it into the keyboard, anew for every press. The clipboard is not emptied by that.
- Typing, carrying, sleep and a box put the thing away at once, the bucket gives way to it (mine). What was in the clipboard before the start the cat does not show by itself, only when pointed at. With "Let clicks through" pointing does not work (mine).
- We gave up Ctrl+Z. Never show the text on the note. Passwords with the mark of password managers are neither shown nor read: we know the kind by the types of the contents (`clip.rs`), and the contents themselves are taken only when the user drops something on the cat or drags out of the paws, and go no further than the system. The cat does not show copied pictures (mine).
- We look at the clipboard once in 100 ms by the number of its change, which takes about a microsecond. The number changes before the contents, and the mark of a password may come last, so a kind counts only when seen twice in a row (`ClipTracker`). The pages get `AppState.clip`: the kind, the number, where from. The checkbox "Show the clipboard" turns it off (`clipboard` in `config.json`), on by default (mine).
- **The thing can be taken from the paws at once, there is nothing to wait for** (the user's request, said twice): press on the paws and pull, and the thing comes, even if the cat has not taken it out yet, pastes, sleeps or it was just taken. So `at` in `parcel.ts` does not look at the animation, and the place is the same as the one where pointing brings it out. The cat is dragged by the head (mine).
- It takes the thing out within 0.2 s of pointing, a paste is stamped within 0.23 s (the user's request: faster). It still goes behind the back smoothly. Near the cat the pointer is polled once in 33 ms, the clipboard still once in 100.
- Only files or text are given from the paws, without pictures and icons: programs prepare them on request, and the drag would hang.
- It gives only a copy: the program where it was dropped does not take the original file away.
- Windows: text cannot be dropped on the cat, that is separate code. The rest is written and checked only by compiling. A video in a browser window counts as music there.

### Accessories

Each has the parts of the body that it takes and its conditions. The list is read from top to bottom: an accessory is worn when at least one of its conditions holds and all its parts are free. An empty list of conditions means "never".

`none` ("Nothing") takes all the parts, so all below it is off. It can be moved, but not removed, and its condition cannot be changed. In the code `none` simply ends the list: if it took the parts, then with AirPods on it would be skipped, and the crown below it would be worn.

**The default order** (the user's request, 2026-12-31): the user's own things on top, then all that is chosen by hand, then what comes by itself, music and AirPods too: "whoever has chosen the ushanka gets the ushanka, and New Year does not change that". Whoever moves something higher keeps it there. An older `config.json` is put into this order once, when it does not know `fire-fireworks` yet (`put_chosen_first` in `config.rs`); in the settings a chosen thing goes above all that comes by itself (`choose` in `edit.ts`).

The settings by default:

```json
{
  "language": "system",
  "color": "system",
  "clickThrough": false,
  "autostart": true,
  "clipboard": true,
  "audio": { "ignore": [] },
  "accessories": [ … ]
}
```

The list itself is in `src/accessories.json`: both `cat-core` (`Config::default`) and the site read it, there is no second copy. The things with events from top to bottom; the others have no conditions and are above them:

| Thing | Parts | Conditions |
|---|---|---|
| AirPods | ears | AirPods are connected |
| Wi‑Fi sign | top | no network |
| headphones `mono` | ears, top | music plays |
| Santa hat | top | New Year |
| graduation cap | top | September 1 |
| pumpkin | top | Halloween |
| mittens | paws | New Year (red ones) and winter |
| popcorn and glasses | `face` | full-screen video |
| USB stick | `side` | a USB stick is in |
| snow | `fire` | winter |
| red flame | `fire` | always |
| scarf | neck | winter |
| wreath, straw hat, maple leaf | top | spring, summer, autumn |
| crown, below `none` | top | always |


With nothing chosen by hand:

| December | On the cat |
|---|---|
| quiet | hat, red mittens and scarf, snow from fast typing |
| music | headphones, red mittens and scarf |
| AirPods, with music or without, if they are already open | AirPods, hat, red mittens and scarf |
| full-screen video | hat, glasses with popcorn, red mittens and scarf |

After January 10 the mittens are the usual, contrasting ones again.

- **Mittens** (`mittens`, part `paws`) in winter, the user's request. The same paw but contrasting: white on the black cat, dark on the white one (the user chose this drawing, variant 5; red ones did not suit). When the cat lies the paws are not seen, and neither are the mittens.
- **Things from sketches** (the user chose by pictures in `.claude/art/new-accessories/`, 2026-12-25): the graduation cap for September 1 and the pumpkin for October 29–31; the ushanka, the antlers (with them the nose is red), the bunny ears (black on the black cat, white on the white one), the bow, the sprout, the halo, the mini kitty (the fur of the other cat), the mouse, the parrot, the octopus, the cactus, the sushi, the toaster, the bow tie and the bell are off by default; the scarf is worn all winter (the user's request). A thing on the neck does not reach the keyboard; for a lying cat it is drawn separately.
- **Simple things are classes** (the user's request), `src/cat/things.ts`: `Thing`, from it `OnHead` and `OnNeck`, and the list `THINGS` with the drawings; their names are in `src/texts`. AirPods, headphones and mittens do not fit in: they follow the ears and the paws and are drawn in `cat-art.ts`. A new thing: by the list at the top of `things.ts`; `things.test.ts` names what was forgotten. The command `npm run entry` turns what was drawn in the editor into a line for `THINGS`.
- New things are not in an old `config.json`; their rows are added by themselves before `none`, beside those that they are beside in the default list (`Config::parse`, except those that were there before 0.3.0: `is_old`). So to put a thing away means to take off its conditions, not to delete the row.
- The top of the head is called `top`, not `crown`, so as not to mix it up with the crown.
- Accessories are seen in all poses: sitting, lying, with the ears down, on fire. They are drawn in the style of the cat, with colours only from the palette of the site. The user approves the drawings by GIFs before the app is built.
- **Looks of one thing** (the user's request): eight headphones (`mono`, `max` which is AirPods Max, `marshall`, `retro`, `gaming` and three colours), a black and white scarf, mittens of seven colours, bow ties of six, an octopus of seven. The colours share one drawing, only the inks change (`Variant` in `things.ts`); on a white cat they are deeper, and the mittens keep a light or dark trim. In `config.json` it is the field `"style"`; the list of looks is in `Style` (`config.rs`) and in `things.ts`, change them together. By default the headphones are `mono`: the others have to be opened. **A look of its own for an event** (the user's request: "red mittens for New Year"): the field `"styles"`, an event and a look, `null` is the first look of the thing. Of the events that are on, the one with fewer days counts (`RAREST` in `rules.ts`, mine); if it has no look of its own or that one is locked: the usual one. The drawings are approved by `.claude/art/rewards/variants.png`, trial styles are in `.claude/art/other-styles/`.
- A mouse button lowers not only the ear but also the cup of the headphones on the same side, by 1 pixel, and the band gets longer (the user's request). When petted the ear goes down and the headphones stay in place; AirPods go down with it (the user's request).
- An ear never twitches by itself, only from mouse buttons (the user's request; in polycode the twitching stayed).
- The scarf does not go up when the cat looks down; it is always in its place and simply lies over the eyes: nothing is cut out of it under the eyes (the user's request, `coversEyes` in `things.ts`). There are two exceptions from the next rule: the scarf and the glasses for films.
- An accessory does not touch the eyes: its pixels right above an eye, below it, to the left and to the right are not drawn, and diagonally they stay, with fur seen under them (the user's rule, common to all accessories; none of the present drawings reaches the eyes, it is for the future ones). Draw everything in `cat-art.ts` through `dress`, not through `stamp`; the things from `things.ts` go through it by themselves. When the cat blinks what was erased does not come back, or else the accessory would flicker (mine).
- AirPods by the user's scheme: 2 pixels high and one greyish pixel inside the ear. At first it was 3, but then the stem reached the eye when the cat looked up sideways, and the user chose 2. White on the black cat, black on the white one.

- **Seasons**: a wreath in spring, a straw hat in summer, a maple leaf in autumn. They are at the bottom of the list, right above "Nothing". **The mask** (`mask`, part `face`) covers the nose, also when the cat looks down (`hidesNose` in `things.ts`, the user's request, 2026-12-31). It has no condition since 0.7.0 (the user's request); the trigger `focus` stays, and whoever has the condition in `config.json` keeps it.
- **Keyboards** (`desks.ts`, part `desk`): contrast, retro, graphite, blue, mint, backlit. They are ordinary things, the cells are the same, only the inks differ. The user's request: close to the usual one.
- **Outfits** (`outfits` in `config.json`): the things and the colour of the cat under a name, at most 12, a name of at most 40 characters. They are saved in the settings and put on there and from the menu "Outfit". A locked thing stays locked in an outfit.

### Triggers of one's own

The user's request of 2026-12-28. All conditions, the built-in ones too, are scripts in Lua (`crates/cat-core/src/triggers/`, `defaults/*.lua`), with one engine on a thread of its own, once a second.

- The triggers of a thing are chosen from a list with a search and chips (`combo.tsx`), with "New trigger" in it. A new one is a form or code; the form writes the Lua itself and knows its file again. **There are only five forms** (the user's request, 2026-12-31): an app is open, in an app (several each, any of them is enough), date and time (every day, by the days of the week, between two dates), battery from and to, and on a Mac "Shortcut". The ready triggers stay in the list to choose from. Files of the forms of before are read: those of these kinds are turned into the new ones, the others open as code (`Old` in `template.rs`). Apps are only picked from the list, not typed (mine).
- **"Shortcut"** (the user's request, 2026-12-31; macOS only): links turn it on, off or the other way round, `littlekitty://toggle?trigger=<key>`, `littlekitty-dev://` in LittleKitty-dev. The form copies them, and they go into the action "Open URLs" of the Shortcuts app (not "URL": that one only holds the address and opens nothing, the user took it on 2026-12-31); scripts ask `system.shortcuts.on(key)`. A new form has the same key until a trigger with it is saved (`spareKey`): the user had copied one link from a form that was left and the other from the next one, and the first led nowhere. What is on is in `switches.json` and survives a restart; a link that no trigger asks for does nothing (mine). The user wanted actions of our own with a list of triggers, and chose the links on 2026-12-31: the system lets Shortcuts talk only to an app whose signature has a team identifier (`linkd`: `requiresValidatedBundle`), and only certificates from Apple have one. Do not try App Intents again without such a certificate.
- **Scripts control only the cat** (the user's decision): they see events and things, but not keys, the clipboard, files, window titles or the network. 4 MB of memory, 50 ms a call. All of the standard library that could hang or catch its own stop is taken out (`GLOBALS` in `lua.rs`).
- A script moves a thing: `cat.thing(id):look(…)`, `:play(…)`, `:fill(…)`. The Wi‑Fi sign works like that too (`defaults/offline.lua`).
- **Triggers of one thing** (the user's request, 2026-12-30): all in one file, `things/<id>.lua` beside the thing, up to 20 calls of `trigger` and the variable `thing`; it can control only this thing. The thing is worn while any of them is on, and nothing is written to `config.json`. The section is on the page of the thing (`private-triggers.tsx`), with code and the same form; the code saves itself (mine).
- **A trigger is picked while the thing is made** (the user's request, 2026-12-31), in the same way as in "What to wear when": `rule-edit.tsx` serves both. A thing that is not drawn yet is written down when it gets one (mine).
- The files `triggers/my-*.lua` are beside `config.json`, edits by hand are picked up. Those that are off are in `triggersOff`. A built-in one cannot be changed, but it can be copied.

### Things of one's own

The user's request of 2026-12-28; it lifts the earlier "we make no pictures of one's own".

- **Any part of the body but burning, several at once** (the user's request, 2026-12-30). The hook `face` is for the face: only what hangs on it may lie over the eyes. A keyboard can have pieces and take other parts too; its four colours are always needed.
- **The simple things of the app can be changed** (the user's request): those of `THINGS` on the head and the neck, listed in `src/editor/app-things.json`. Popcorn, headphones, AirPods, mittens, the mask, the Wi‑Fi sign, the USB stick, the keyboards and burning cannot. The change is a file with the id of the app's thing, `things/scarf.json`; "Reset to factory" deletes it and brings back the triggers. What is locked cannot be changed, and a locked look is neither shown nor lost (mine). The names of the thing and of the looks it came with stay, the app translates them (mine). Rust: `workshop.rs`.
- The file `things/my-*.json`, data only: colours in pairs for the black and the white cat, looks, transitions between them and movements, pieces of the picture, each of which holds on to the head, an ear, the neck, a paw or the place beside the keyboard. The format and the limits are in `things.rs`; `own.ts` and `hang` in `cat-art.ts` draw it. The app keeps the rules of drawing (eyes, paws, sleep, keyboard), whatever is in the file.
- A thing of one's own is open at once. A new one goes on top of the list without triggers (the user's request, 2026-12-30: the highest priority), so nothing changes on the cat until it gets one. Those that were there before keep their place (mine).
- **The pieces are tabs above the canvas**, and the keyboard is the first of them (the user's report, 2026-12-31: after a piece was added there was no way back to the keyboard). "+ Piece" asks where it goes.
- **The editor** (`src/editor/`): `model.ts` pure edits, `canvas.tsx` cells, `stage.tsx` a live cat beside them. It saves by itself (`session.ts`: one write at a time, a failed one is repeated, undo survives going to the triggers and back), and "Back" waits for the write. A new thing that was not touched is not saved. The tools and colours are by the canvas; looks, movements and pieces are folded until they are needed; the letters of the tools work on the whole page. The cells at the eyes and on the keyboard are hatched: they will not be seen. `made.json` is all that the tests of the editor make, and the test of `cat-core` reads the same: `npx vitest run --dir src src/editor -u`.
- On the page of a thing there are "Always wear" (below it one sees what is worn instead and why) and "Try it on": 30 s on the live cat, over the holidays, and the settings do not change (mine, `try_on`); it comes off at once when the page of the thing is left or the window is closed (the user's report, 2026-12-31); of the window the app tells itself (`settings_closed`), a page that is being closed has no time to. If an "always" thing has taken another part, the former "always" on it is taken off when the page is left. A part is freed together with the last piece on it (mine).
- **`.kitty`**: a thing, its private triggers (`private`) and the user's triggers it needs in one file (`kitty.rs`), saved in Downloads. On opening it first shows the picture and the code, and nothing runs before "Add". A name that is taken is changed, in the triggers too. "Always" is not taken from the file (mine). A changed thing of the app goes into the file as a thing of one's own (mine).
- What was deleted, and what was there before an edit by Claude Code, is in `before/`, one version, with a button "Restore". An id that lies there is taken: a new thing of the same name gets another one, so what was deleted is not lost (mine). A deleted trigger stays chosen in the things as "gone" until the user takes it off, so "Restore" brings back all of it.

### MCP for Claude Code

The user's request of 2026-12-28. Off by default (`mcp` in `config.json`); the checkbox and the command are in "Advanced".

- `LittleKitty mcp` speaks MCP through stdin and stdout and passes the calls to the running app through the socket `mcp.sock` in its folder (on Windows a named pipe, `win-sensors/src/pipe.rs`), open only to this user. No port is opened, and without the checkbox there is no socket.
- The tools are in `cat-core/src/mcp.rs`: `guide`, `list`, `read`, `save_thing`, `save_trigger`, `preview`, `try_on` (30 s on the live cat), `delete`. The format is described in `mcp_guide.txt`; a test checks the example from there.
- It can change only the user's own, with `my-`, and the simple things of the app that are open. `save_trigger` with `thing` writes the triggers of one thing. It learns nothing of keys, the clipboard, open programs and the state of the system: a trigger is checked on made-up data.
- The page of the cat draws the picture (`poses.ts`, the events `shoot` and `trial`, the command `shot`).
- Checked on 2026-12-28 with a real build and a separate folder: pictures, saving, trying on, turning it off with the checkbox. Not checked with Claude Code itself and on Windows.
- The path of the socket is at most 103 characters, or macOS does not create it: take a short trial folder for `HOME`.

### Achievements

The user's request of 2026-12-25; they agreed to the categories on 2026-12-26. On 2026-12-29 they made it milder: 28 hours instead of 100, AirPods open from the start, a button instead of the secret.

| Category | Things | Open |
|---|---|---|
| at once | Santa hat, mittens (red ones too), scarf, graduation cap, pumpkin, headphones `mono`, AirPods, red flame, snow, Wi‑Fi sign, USB stick | from the start: what comes by itself is there for all |
| common | bow, sprout, bow tie, bell, cactus, the contrast and blue keyboards | after 15 minutes to 7 hours |
| rare | mouse, sushi, bunny ears, antlers, ushanka, the mint and retro keyboards | after 4 to 13 hours |
| epic | parrot, toaster, halo, mini kitty, blue flame, thunderstorm, the graphite and backlit keyboards | after 11 to 19 hours |
| legendary | crown, Matrix, octopus, disco (24 hours), fireworks (26 hours), ice (28 hours) | after 20 to 28 hours |

- These are hours of active typing: 20 presses a minute and more are a whole minute, 10 are half of it, and nobody earns more than a minute in a minute. The minute runs from the first press, a held key counts once (mine). At two hours a day everything is open in two weeks.
- Colours and looks come separately, on the half hour, and only for things that are open. The whole ladder is `PRIZES` (`cat-core/src/progress.rs`); two prizes never come together.
- Only the minutes, to a tenth, and what is open are written to the disk, in `progress.json` beside `config.json`. Neither the presses nor their number are written: this does not bring back the counter of 0.2.0.
- The cat does not wear what is locked. A locked look is drawn as the first look of the same thing.
- **The box** (the user's request: "a fun animation", approved by `.claude/art/rewards/new.gif`): what was earned falls on the cat's head in a box, the box shakes, the thing flies out and hangs above it, the cat jumps and catches it. The rarer the thing, the more confetti. The drawing is in `gift-art.ts`, the cat under it in `gift.ts`.
- The box waits until nobody has typed or petted the cat for 2 s, and does not come to a sleeping one. One can type under it. If the cat is picked up, the box vanishes and comes again. A thing is open only when the cat has shown it. Then the cat wears it for 30 s and dresses as usual (mine).
- **"Open everything at once"** (the user's request, 2026-12-29) is a button in "Advanced", where the field for the secret was; the secret is gone from the code. It works once: everything opens, and the button is gone for good (the user's request, 2026-12-30).
- If several prizes are earned when the app starts, as after an update that shortens the ladder, one comes in a box and the rest are simply open (mine, `open_quietly`).

### Settings

- The main page (the user's request: "a simpler system"): the cat as it is dressed now, and how long until the next thing; below that head, ears, face, neck, paws, keyboard, the place beside it and "When you type fast", with one "always" thing for each. Locked things are seen as silhouettes, and under the pointer it is written when they open. Holidays, winter and music dress only what is free; if something is worn instead of the chosen one, it says under the row what and why.
- A thing on two parts of the body stands in one place: the ushanka at the head, the headphones at the ears (mine). A chosen thing goes above all that comes by itself, the order of the others does not change.
- Only one thing can be "always" on a part of the body, the others lose it (the user's request).
- "What to wear when": the former list. The order is changed by dragging, a click on a row opens its conditions and looks; if there are several conditions, a look is chosen for each. Under the name it says when the thing is worn or will open. What is below "Nothing" is grey.
- "Triggers" and "My things": pages of their own, see "Triggers of one's own" and "Things of one's own".
- "Advanced": exceptions for sound, Claude Code and "Open everything at once".
- At the left is a picture: the cat in this thing, of the same colour as on the screen (the user's request, `preview.tsx`).
- A row follows the pointer, its neighbours make room on a spring (`use-sliding.ts`), checkboxes change at once, without waiting for the app. The window is black and white with accents (the user's request, 2026-12-31: "not all one grey spot"): the main button of a page and all that is chosen are blue, `#0070f3`, the user chose the colour; whatever deletes is red and asks once more (`danger.tsx`).
- The main page also has the colour of the cat in pictures, "Let clicks through", "Start with the system", "Show the clipboard", the language and the size (small, normal, large: 3, 4 and 6 points a cell) as lists that come down (the user's request, 2026-12-30, `select.tsx`) and "Hide the cat from others" (it is not in recordings and shared screens, off by default), the state of the permission and updates.
- Starting with the system is on by default (the user's request): the LaunchAgent `com.lixelv.desktop-cat.plist` on macOS, the key `Run` in `HKCU` on Windows. From a `.dmg` and from a development build it is not turned on (mine).
- `config.json` is in `~/Library/Application Support/com.lixelv.desktop-cat/`, on Windows in `%APPDATA%\com.lixelv.desktop-cat\`, with `window.json`, the place of the window, beside it. Edits by hand are picked up within a second. A file with a mistake is not overwritten: the last good version works, and the settings show the mistake.

### Eight languages

The user's request of 2026-12-29 (English and Russian) and of 2026-12-30 (German, Spanish, French, Japanese, Chinese, Korean): the app, the site and its documentation. The system's language when it is one of these, English otherwise. Chinese is simplified for all of China, Taiwan too (mine).

- The choice is `language` in `config.json`: `system` (by default) or one of `en`, `ru`, `de`, `es`, `fr`, `ja`, `zh`, `ko`; it is in the menu ("Language") and on the main page of the settings, and works at once, without a restart. **Whoever chooses the language that the system has follows the system from then on, and another one stays whatever the system does** (the user's request): so the first is written as `system`. The system is asked once, at the start (`Sensors::language`). The pages get the language that is spoken now from `AppState.lang` and that of the system from `systemLang`.
- **The names of the languages are in the language that is spoken now**, with a flag in the cat's style beside each (the user's request). The flags are drawn cell by cell in `src/texts/flags.ts`, 17×11 with the outline; **the user approved exactly these on 2026-12-30**, do not change them. The site takes the same ones.
- What Rust says (the menu, errors, updates, comments in the triggers that the form writes) is in `crates/cat-core/src/texts/*.rs`, taken with the macro `say!`. What the pages say is in `src/texts/*.ts`, taken from `t`; `languages.ts` is the list, `all.ts` has all of them together for the app. The site has `landing/src/texts/*.ts` and `landing/src/texts/docs/<language>/`, takes the names of things from the app and loads only the language of its page (`setLang`, `loadDocs`). A text that one language lacks does not compile.
- A new language: `Lang` in `lang.rs` and `languages.ts`, the texts in the four places, a flag, `src-tauri/lproj/` with a line in `tauri.conf.json`, the pages in `landing/<language>/` and a line in all the others and in the list of both redirects. The compiler and the tests name what was forgotten.
- `t` changes while the app runs, so do not keep a part of it in a constant of a module. Names of things, looks, coats and emotions are not in the data of `src/cat`, only in the texts.
- The words are the same everywhere: the documentation names buttons and errors exactly as the app does in that language. It speaks to the reader informally: du, tú, tu, 你, です・ます, 해요 (mine).
- What the user has named (things, outfits, triggers) is never translated. A trigger written by the form in any language opens in the form in all of them. The built-in triggers are in English in the files; the pages name them by their ids.
- MCP, `mcp_guide.txt` and the log are in English only. The permission prompts of macOS are in `src-tauri/lproj/*.strings` and follow the system, not the choice in the app: macOS shows them.
- Russian stays in: the translations, `ids.rs` (it makes a file name of a Russian name), the search (it takes the two Russian letters for "e" and "yo" as one), and tests of these. `src/texts/texts.test.ts` and `landing/src/texts/texts.test.ts` fail when Russian shows up elsewhere in the code. The reel of 2026-12-24 (`.claude/art/reel`) and the captions of the others stay Russian: the videos are finished.

### Updates

- At the start and once in 6 hours the app asks GitHub where `releases/latest` leads: the address has the number of the last version. If it is newer, the menu gets "Update to …" and the settings a banner with a button. Nothing is installed by itself.
- GitHub did not answer: again after 5 s, then twice as late each time, but at most after 8 hours (the user's request, `Retry` in `cat-core`). After an answer again once in 6 hours. The cat starts with the system, often before the network does.
- At the bottom of the settings is the button "Check for updates" (the user's request) and how the last check ended. When there is a new version, "Update" is in its place. "Checking…" is seen only after a press, repeats without a network are silent.
- The system's `curl` downloads, there are no new dependencies and keys (mine).
- macOS: the new app is copied from the `.dmg` beside the old one; it is checked that the signature is the same as that of the running one and that the version is right, and only then they change places. So the certificate `desktop-cat` must not be lost. An ad hoc signature cannot update.
- Windows: the installer is started with `/P /R /UPDATE`. There is no signature, so https and GitHub are all the protection.
- It failed: the reason is seen in the settings, with a button to the download page.
- The versions 0.1.0 and 0.2.0 cannot update, they have to be updated by hand once. The new version does not touch the file `stats-<year>.json` of 0.2.0.
- The full way (button, download, restart) and the replacement in `/Applications` are not checked: that needs a release newer than the installed one. The replacement and the refusals are checked on a built `.dmg`, among them the real 0.3.0 to 0.4.0: `CAT_APP=… CAT_DMG=… CAT_VERSION=… cargo test -p desktop-cat -- --ignored signature`. Not run on Windows.

### The site

The folder `landing/`, a separate npm project: React, Vite, Tailwind, shadcn/ui (the user's request). The palette is copied from `polycode/frontend/src/index.css`. The design and the plan are in `docs/superpowers/plans/2026-12-24-landing.md`.

- The address is https://little.lixelv.com; the project `little-kitty` in Cloudflare Pages is connected to the repository (the user's request): a push to `main` with changes in `landing/` or `src/` builds and publishes the site by itself. The old project `littlekitty` was uploaded by hand, git cannot be connected to such a one.
- **Eight languages** (the user's request, 2026-12-29 and 2026-12-30): `/en/`, `/ru/`, `/de/` and so on are pages (`landing/<language>/index.html`) with the same script, each with its own title and description. `/` leads to one of them by the browser's language, or by what was chosen here before; direct links lead nowhere else. At the top right are a list of the languages with flags and a button for the theme. The language of the browser, chosen there, is not remembered as a choice: `/` goes on following the browser, as in the app.
- **The theme** follows the system until it is switched; switched back to what the system has, it follows the system again (mine). `public/theme.js` sets it before the first paint, `src/lib/theme.ts` afterwards.
- **One download button, for the system of the visitor** (the user's request, 2026-12-30): a Mac sees only the one for Mac, Windows only its own, and so do the requirements under it. A phone and Linux have no file of their own, so there both buttons are seen (mine). `landing/src/lib/system.ts` tells the system; the choice "macOS / Windows" at the installing changes the button there and all the code of the documentation: the names of apps, folders and commands (`codeFor`, `APPS`). Examples are written with the ids of macOS.
- The direct links are `VITE_MAC_DOWNLOAD_URL` and `VITE_WINDOWS_DOWNLOAD_URL`: for the site they are set in the settings of the Cloudflare project, for a build at home in `landing/.env`, with an example in `.env.example`. Without a link, or with anything but `https://`, the button is grey. The links are built in: after a change build again.
- The cat is alive and is drawn from `src/cat` and `src/rules.ts` (`@app` in `landing`), the names and the list of things come from there too, so the site changes together with the app. From `src/settings` the site may take only files without React: it has no second copy of React.
- In the fitting room everything is there: events, things for every part of the body, their looks, burning and colour (the user's request). The last press wins (mine, `landing/src/lib/fitting.ts`): in the app the order of the list decides. When a way of burning is chosen, the cat types fast by itself for three seconds, so that it is seen (mine).
- The section "New things come in a box": which things typing opens and after how long, and the chosen one falls to the cat in a box (mine). The list is in `landing/src/lib/ladder.ts`, a test compares it with `PRIZES`. The number of the version under the buttons comes from `package.json` in the root, the link "What’s new" leads to the last release.
- On the first screen the colour of the cat is the opposite of the theme (mine): a black one on a black page loses its outline and keyboard. In the fitting room the colour is as in the app.
- The sections: seven cats, a film and music with a pause (`theatre.tsx`), the clipboard (`pockets.tsx`), the fitting room, extending the cat, the box, "And also", privacy, installing. In the clipboard one the buttons work, and so do real Cmd+C and Cmd+V, pointing at the paws and dropping one's own files and text; the page learns only the kind (`lib/dropped.ts`) and does not read the contents. Nothing can be dragged out of the paws on the site, and it says so (mine).
- **Extending the cat** (the user's request, 2026-12-29: programmers should see that everything can be extended, with accessories and events of one's own): a section on the page (`workshop.tsx`) with three examples to play with, and the documentation at `/en/docs/`, `/ru/docs/` and the others; `/docs/` leads to one of them as `/` does. The scripts do not run on the site, the cat only does what they do in the app.
- **The documentation is made like that of shadcn/ui** (the user's request, 2026-12-30: with sections and descriptions): 35 pages in six groups at the left (Lua API is the last one and folded until it is needed, the user's request, 2026-12-30), what is on the page at the right, a search (Cmd+K), "Copy page" as Markdown, live examples with their files. A page is data in `landing/src/texts/docs/<language>/`, one file for each group; what is in backticks is code, `[words](page#place)` is a link. `docs.test.ts` compares every language with English and checks the links. A new page is an entry in all the languages: `docs-pages.ts` makes an HTML file with its own title for each, and between them only the address changes, without loading (`route.ts`).
- A live example is a line in `landing/src/docs/demos.ts`: its files, the thing, the controls, and what the script would answer. The files are in `landing/src/docs/examples/`, and `crates/cat-core/tests/docs.rs` runs them in the engine of the app: a new example goes there too. When the Lua library, the limits, the texts of errors or the format of things change, change `mcp_guide.txt` and the documentation together.
- Apple has not notarised the app, so the page has the step "Open Anyway". The names are those of macOS 27. The way itself is not checked on another Mac; the user has Gatekeeper turned off. If the app is notarised, take the step out.
- Promise on the page only what the app can do.
- Not checked in Safari and on a real phone: we looked in Chromium.

## What we do not make

- The App Store. Ways of burning of one's own (the user agreed that those need an update). A keyboard shape of one's own: only colours.

## Windows

- Since version 0.2.0, 64-bit Windows 10 and 11, an NSIS installer for the current user, without administrator rights. There is no signature, so SmartScreen warns.
- AirPods are not tracked. An event that the system does not have never goes off and is not offered in the settings. AirPods can be put on by the condition "always" everywhere.
- The rules, the drawing, the settings and the format of `config.json` are common, the system is behind the trait `Sensors`.
- Input: raw input, not a hook: a hook delays the input of others. Once a second it is checked that the held keys are still held: the lock screen and administrator windows keep releases for themselves.
- Pause and video: the system's media controls (`GlobalSystemMediaTransportControls`). Browsers call everything music, so there a video is also all that plays over the whole screen.
- Sound: the sessions of the mixer (WASAPI) by the name of the program's file, `chrome.exe`. Whoever keeps the output open in silence does not count: we look at the level too.
- The window is an ordinary one, not a panel. Windows makes a new window at least 136 pixels wide, so the size is set again after it is created. `window.json` is in pixels, not in points.

## Approaches

1. **A web page draws, Rust listens to the system (chosen).** The ready drawing is moved almost without changes, and only three sensors are written for the system. The price: memory for the WebView.
2. All in Rust, without a page. Lighter in memory, but the drawing and the settings would have to be written anew.
3. A fork of [BongoCat](https://github.com/ayangweb/BongoCat), also a pet on Tauri. The window and the input are ready, but the code is foreign, and the drawing and the rules of accessories are ours anyway. Useful as an example.

The user approved a sketch with the first approach; the second and the third were not discussed.

## Technique

- The window: `tauri-nspanel` 2.1, because an ordinary window may not show over a full-screen app. The level of the window is 499, do not raise it above 500 (`LEVEL` in `panel.rs`): there macOS draws what is dragged, and windows above it do not learn of the drag, and the file falls into the window below the cat. Checked by trial on 2026-12-27, we did not find it in the documentation.
- Keys and mouse buttons: `CGEventTap` in the mode `listenOnly`, directly through `objc2-core-graphics`. We do not take `rdev`: its last release was in 2023.
- Sound: the process objects of Core Audio (`kAudioHardwarePropertyProcessObjectList`, `kAudioProcessPropertyIsRunningOutput`, `…IsRunningInput`) through `objc2-core-audio`. Polled once a second: on Apple's forum they write that listening to `IsRunningOutput` does not work.
- Pause: Safari and others keep the output open on a pause too, so `player.js` asks Now Playing (`MRNowPlayingRequest` of the private MediaRemote). Since macOS 15.4 it answers only Apple's programs, so `osascript` asks. There is one helper, it lives only while someone has sound open or a pause lasts, an answer takes 1–2 ms. Titles are not read. No answer three times in a row: until a restart all is as before, by the open output.
- Now Playing knows one app, the last one. Who was paused before it `MediaTracker` remembers by the number of the process: the helpers of WebKit have the same name in all programs.
- Video or sound: whoever shows a video asks the system to keep the screen on (`IOPMCopyAssertionsByProcess`). A video completely covered by other windows does not ask, and counts as sound.
- Full screen: a window as large as the screen with no Finder desktop below it. The size alone is not enough: beside the notch an ordinary stretched window is the same. None of this needs a permission.
- AirPods: the Bluetooth devices in the list of Core Audio, the model by `kAudioDevicePropertyModelUID`, not by the name, which can be changed.
- Which AirPod is in an ear macOS knows (`primaryInEarStatus`, `primaryBudSide`), but it tells only its own programs, and nobody fills these fields in `IOBluetoothDevice`. So `buds.rs` listens to the Bluetooth LE advertisements that AirPods send to everyone: `4C 00 07 19 01`, the model, the byte of the state. The parsing is in `cat-core/src/airpods.rs`, compared with LibrePods, CAPod and the table of hexway. It listens only while AirPods are connected: until the first answer, but at most 6 s, then 2 s of rest. Those of others are cut off by the model and the strength (−70 dBm, mine).
- The rule that chooses accessories is a pure function that does not touch the system.
- The list of open programs is dear (about 5 ms), so the engine of the triggers asks for it itself and only if the text of a trigger that is on has `app` in it.
- Far from the cat the page is told of the pointer only when the eyes may turn, and once a second. The bounds of the look are both in `gaze.rs` and in `lookAt` (`cat-art.ts`), change them together.
- A frame goes onto the canvas as one picture (`putImageData`): the canvas is exactly 22×31, colours only as `#rrggbb`. Burning is not computed between ticks, so an `Effect` changes only on a tick.

- Once a second Rust polls sound, AirPods, the permission, secure input and reads `config.json` again (the file is not watched separately). Once in 100 ms on the main thread it looks at the pointer, the window and the screens, near the cat once in 33 ms.
- The key tap turns on by itself as soon as the permission is there. If macOS turned it off, or a password field began, the page gets `reset`, and the paws are let go.
- A held key (key repeat) does not warm the cat up, unlike in polycode: in games and when scrolling with the arrows it would burn all the time. The numeric pad hits the right side of the cat's keyboard (mine).

## Layout

```
crates/cat-core/      the rules without the system, tests on any OS: key codes, AirPods models,
                      AudioTracker (2 s and 3 s), Config and ConfigStore, the kind of the clipboard (clip.rs), when to tell of the pointer (gaze.rs), minutes and prizes (progress.rs), the place of the window, the trait Sensors,
                      triggers/ the Lua engine and the built-in triggers, things.rs things of one's own, own_files.rs their files, workshop.rs all changes of things and of their private triggers, kitty.rs, mcp.rs,
                      lang.rs and texts/ what Rust says in every language
crates/mac-sensors/   Sensors for macOS (Core Audio, CGEventTap, CoreBluetooth, clipboard and dragging) and examples/ (probe.rs, signals.rs, shots.rs)
crates/mac-links/     the small app inside the app that takes the links (macOS)
crates/win-sensors/   Sensors for Windows (raw input, WASAPI, clipboard and dragging)
src-tauri/src/        main.rs    the start
                      panel.rs   the window of the cat (NSPanel)
                      follow.rs  pointer, screens, remembering the place
                      windows/   panel.rs and follow.rs for Windows
                      state.rs   the poll of every second, the event `state`
                      autostart.rs starting with the system
                      update.rs  a new version: check, download, replacement
                      palette.rs the palette of emotions and the files of stickers
                      mcp/       `LittleKitty mcp` and the socket
                      links.rs   the links for Shortcuts (macOS)
                      commands.rs, tray.rs (the menu and the settings window)
src-tauri/links.mjs   puts Links.app together, before the bundle
src-tauri/lproj/      the permission prompts of macOS in every language
src/accessories.json  the things by default: order, conditions, looks
src/rules.ts          what is worn (activeEvents, asToday, worn, drawnAs, fireOf), what is open (openedBy) and the common types AppState, Config
src/texts/            what the pages say in every language, flags.ts the flags
src/cat/              cat-art.ts the drawing, things.ts things and their looks, coats.ts coats, cinema.ts films, parcel.ts and parcel-art.ts what was copied, burning.ts burning, kindle.ts, flame.ts, snow.ts, crystals.ts, storm.ts, matrix.ts, disco.ts and fireworks.ts its kinds, gift-art.ts and gift.ts the box with a new thing,
                      portrait.ts the picture of the cat in one thing for the settings and the site, brain.ts behaviour, motion.ts frames in between, main.ts the page of the cat,
                      own.ts things of one's own, poses.ts poses for the editor and MCP
src/editor/           the editor of one's own things: session.ts saving and undo, entry.ts a thing as a line for THINGS (npm run entry)
src/palette/          the palette of emotions, drawn by emotions.ts, sticker.ts, webp.ts and gif.ts of src/cat
src/settings/         the settings window in React: wardrobe.tsx parts of the body, accessory-list.tsx the list with conditions, advanced.tsx Claude Code and "Open everything at once", select.tsx a list that comes down, triggers.tsx, trigger-form.tsx, private-triggers.tsx the triggers of one thing, combo.tsx, things.tsx, rule-edit.tsx when a thing is worn, danger.tsx the red button,
                      names.ts names, edit.ts edits of the list, spring.ts and use-sliding.ts the movement of rows
art/                  only what the project needs: the icon, the pictures of README.md, `npm run entry`; bundle.mjs builds the code of the cat for them
.claude/art/          drafts, variants the user chose from, videos, wallpaper, Product Hunt (the user's request, 2026-12-31). Not in git: only on this Mac, what was there before is in the history. New drafts go here too, not into art/. Finished pictures of the first versions in gif/. The plans still say art/
e2e/                  tests of the whole app: kitty.ts starts an app and shows its pages, build.mjs builds what they need
landing/              the site: en/, ru/, de/, es/, fr/, ja/, zh/ and ko/ its pages, index.html leads to one of them, App.tsx the page, components/cat.tsx the cat on the page, switches.tsx the list of languages and the theme, emotions.tsx emotions, skins.tsx, theatre.tsx and pockets.tsx what was new in 0.4.0, fitting-room.tsx the fitting room,
                      docs/ the documentation with its examples, workshop.tsx extending the cat, texts/ every language, lib/ links, theme, fitting and input; components/ui/ from shadcn
.claude/art/alive/            GIFs of petting, going out, sleep, two keys, carrying and the start, played by the real brain.ts: python3 render.py [accessories]
.claude/art/new-accessories/  sketches of the things 1–60, from which the user chooses: python3 render.py
.claude/art/rewards/          colours, four ways of burning and the box with a new thing: python3 render.py
.claude/art/ideas/            raw GIFs of eight ideas of 2026-12-26, none chosen so far: python3 render.py
.claude/art/ideas-0.5.0/      56 ideas for 0.5.0 of 2026-12-27, 33 new draft GIFs, nothing chosen so far: python3 ../ideas/render.py,
                      the page to choose on: node page.mjs (choose.html)
.claude/art/offline/          four variants of "no network" of 2026-12-28, drafts; the second is chosen: python3 ../../../art/readme/render.py
.claude/art/emotions-2/       variants of the emotions from which the user chose on 2026-12-29: node render.mjs
.claude/art/emotions/         fifteen emotions on three cats, drawn by the app's code: node render.mjs
.claude/art/clipboard/        films and the clipboard: chosen.mjs plays what the user chose (python3 chosen.py, chosen-*.gif);
                      all 12 animations in 4 variants each: python3 render.py, sprites python3 sheet.py, the page to choose on: node page.mjs
.claude/art/burning-2/        four drafts of burning of 2026-12-31, of which the user chose the disco and the fireworks
.claude/art/skins/            coats over the real drawing: python3 render.py; the chosen ones: python3 render.py chosen 1 2 3 11 12
.claude/art/wallpaper/        wallpaper: a seamless tile with all coats, things, ways of burning and poses in rows: python3 render.py
art/readme/           animations and buttons for README.md, played by the app's code: python3 render.py, needs Pillow and NumPy
.claude/art/producthunt/      the gallery 1270×760 (twelve slides; 9–12 of 2026-12-30: the languages, own code, Claude Code, the documentation) and the icon for Product Hunt; scenes.mjs plays the app's code, the first frame of each slide is its best one, pickle.kitty is a thing the user drew, before/ is the first gallery: python3 render.py [slide…], needs Pillow, NumPy and JetBrains Mono; for 12-docs first docs.mjs takes screenshots of the site, then DOCS=<their folder>; the launch is set for 2026-12-30, 11:01 Moscow time, https://www.producthunt.com/posts/littlekitty
.claude/art/producthunt/demo/ a calm video of all that there is, 1920×1080, 106 s, to Bach's Prelude in C: littlekitty-demo.mp4 and cover.png, built as reel-4 (score.mjs, play.swift from reel, mix.py with the piano of reel-3, demo.html, render.mjs)
.claude/art/reel/             a video for Reels: score.mjs the notes and times of the scenes, play.swift music, mix.py sounds and the mix,
                      reel.html and render.mjs the picture, littlekitty.mp4 the finished video (littlekitty-1.mp4 the first version)
.claude/art/reel-2/           the second video, "Knock-knock-knock, cat" to Beethoven's Fifth: the same parts, play.swift shared with the first,
                      cat.ts the real cat, cover.png the cover; the script is in docs/superpowers/plans/2026-12-25-reel-2.md.
                      Publish only after the release of 0.3.0: 0.2.0 still has the counter, and the video says "does not store key presses"
                      Do not build it again: in the scene "stretches" the cat now simply sits, stretching was taken out
.claude/art/reel-3/           the third video, "Work, human": a variation on the Moonlight Sonata and the voice of the cat, score.mjs, piano.py the piano, voice/ ready phrases,
                      littlekitty.mp4, cover.png; the script is in docs/superpowers/plans/2026-12-27-reel-3.md
.claude/art/reel-4/           the fourth video, "We are working": Vivaldi's "Winter", without a voice, looks like the first; score.mjs the notes and times of the scenes,
                      text.mjs captions in two languages, littlekitty.mp4 and cover.png in Russian, littlekitty-en.mp4 and cover-en.png in English;
                      the script is in docs/superpowers/plans/2026-12-29-reel-4.md, not published yet
.claude/art/trailer/          the trailer for the user's Telegram channel, 1080×1350, 72 s, in Russian, to a track of the user's (bloodbath.wav, not in the repository): littlekitty-trailer.mp4 and cover.png;
                      score.mjs the scenes on the bars of the track, mix.py cleans it and gives it an end, trailer.html, render.mjs; wide.py makes wide/, the app's burning on a grid as large as the picture; hats.ts four wizard hats, the user chose the first;
                      notes.json the notes of the track, which the cat types and changes clothes to (python3 notes.py bloodbath.wav notes.json);
                      node score.mjs score.json, python3 mix.py score.json bloodbath.wav mix.wav, node render.mjs score.json mix.wav out.mp4; the script is in docs/superpowers/plans/2026-12-31-trailer.md
```

- Rust sends the pages the event `state` (`AppState`), and the window `cat` also `input` and `pointer`. The commands: `get_state`, `save_config`, `request_input`, `request_bluetooth`, `show_menu`, `instant_shots`, `request_shots`, `check_update`, `install_update`, `open_releases`, `open_drive` (open the USB stick), `grab`, `give` (something is dragged out of the paws; how it ended comes as the event `given`), `open_palette`, `palette_look`, `show_palette`, `close_palette`, `feel`, `keep_sticker`, `give_sticker` (emotions), `take_prize` (the cat has shown a thing), `open_all` (everything at once, for good), `wears` (what is worn, for the triggers), `read_trigger`, `write_template`, `save_trigger`, `delete_trigger`, `known_apps`, `save_thing`, `delete_thing` (of a thing of the app: back to factory), `read_private`, `save_private`, `restore_private`, `try_on` (try on for 30 s), `end_trial`, `kept`, `restore_thing`, `restore_trigger`, `export_thing`, `opened_kitty`, `read_kitty`, `look_at_kitty`, `add_kitty`, `mcp_command`, `shot`, `open_shortcuts`, `copy_link`.
- `Config` is described twice: `crates/cat-core/src/config.rs` and `src/rules.ts`. Change them together. `gift.test.ts` compares the names of the prizes in `PRIZES` with the drawings.

## Commands

The Documents folder is synchronised with iCloud, which gives every `.app` folder the attribute `com.apple.FinderInfo`, and with that `codesign` refuses to sign. So `target` is a link to `~/Library/Caches/desktop-cat/target`. In a new place, or if Caches was cleaned: `mkdir -p ~/Library/Caches/desktop-cat/target && ln -sfn ~/Library/Caches/desktop-cat/target target`.

```bash
npm ci
npm test                      # vitest: drawing, behaviour, rules, edits of the settings
npm run entry -- thing.kitty [id]   # a thing from the editor as a line for THINGS
npx tsc -b
cargo test                    # cat-core, and the examples of the documentation
npx playwright install webkit # once, for the next one
npm run e2e                   # the whole app, on this Mac: see "Tests of the whole app"
cargo clippy -p desktop-cat -- -D warnings
npm run tauri dev             # with live reload; the terminal then needs the input permission
APPLE_SIGNING_IDENTITY=desktop-cat npm run tauri build
CI=true APPLE_SIGNING_IDENTITY=desktop-cat npm run tauri build -- --bundles app,dmg   # the .dmg in target/release/bundle/dmg/, Apple Silicon only
npm run app:dev               # LittleKitty-dev.app in target/release/bundle/macos/, see below
cd .claude/art && python3 render.py     # GIFs, needs Pillow
python3 art/icons.py && npx tauri icon art/icon.png -o src-tauri/icons   # icons
```

**Tests of the whole app** (the user's request, 2026-12-31: test all of it before it is given to them), `e2e/`, macOS only. Playwright shows the real pages in WebKit, as the windows of the app do, with a real mouse and keys, and each test has a real app with a folder of its own in `/tmp`, which answers the pages through a socket (`src-tauri/src/e2e.rs`, only with the feature `e2e`, never in a release). The cats of the tests are never on the screen and never take the focus, two run at a time and with a low priority (the user's request). What would open a program, ask for a permission, go online or change the clipboard is only written down (`OUTSIDE` in `e2e/kitty.ts`). Not covered: real key presses, dragging in and out, the windows themselves, sound and AirPods. Look at the pages in WebKit and not only in Chromium: there a press on a button takes the focus away, so "Really delete?" never deleted.

**LittleKitty-dev** (the user's request, 2026-12-31) is an unreleased build in `/Applications` beside the released one, with its own identifier, folder and permissions: `src-tauri/tauri.dev.conf.json` and `KITTY_ID` (`ID` in `main.rs`, for the LaunchAgent and the socket). It is only for this Mac. "Update" refuses in it, because the certificate is another one.

The site:

```bash
cd landing && npm ci && cp -n .env.example .env
npm run dev                   # http://localhost:5180
npm test                      # npm test in the root does not run its tests
npm run build                 # static files in landing/dist/
npx shadcn add <component>
```

The video; it needs ffmpeg, Chrome, numpy, `playwright-core` and the orchestra samples of Logic (`/Library/Application Support/Logic`):

```bash
T=$(mktemp -d); mkdir $T/stems; cd .claude/art/reel
node score.mjs $T/score.json                      # all times are taken only from here
swiftc -suppress-warnings -O play.swift -o $T/play && $T/play $T/score.json $T/stems
python3 mix.py $T/score.json $T/stems $T/mix.wav
PLAYWRIGHT=<folder of playwright-core> node render.mjs $T/score.json $T/mix.wav littlekitty.mp4
PLAYWRIGHT=<folder of playwright-core> node render.mjs $T/score.json $T/mix.wav $T/frames.png 0,5,12   # only frames
```

The third video is built from `.claude/art/reel-3` with the same commands: `play.swift` is taken from `../reel`, `piano.py` plays the piano with the Steinway samples of Logic, and `mix.py` calls it itself. The moment `-1` in the list of frames is the cover: `… cover.png -1 1 1080`. The voice was recorded through OpenRouter, the model `elevenlabs/eleven-v4`, the voice `laura`, sped up 1.17 times; the recordings are in `voice/`, the build needs no network.

The fourth video is built from `.claude/art/reel-4` with the same commands, `play.swift` from `../reel`, the cover is the moment `-1` too. The second argument sets the language: `node score.mjs $T/score.json en` (or `ru`), then the same commands; the music and the scenes are the same in both, so the instruments need to be played only once. The notes come from the score of the Mutopia Project (RV 297, the first movement).

What the videos taught (the user's numbers, 2026-12-27): the first got 2090 views and 22.7 % skipped it at once, the second 182 and 66.5 %. In the second the camera jumps all the time, above all in the first seconds. The third, white and with a voice, did as badly as the second (the user, 2026-12-29), so from now on without a voice, only text on the screen (a Russian and an English version, the user's request), and it looks like the first: a dark background, one big cat. There are few views and the cause is a guess, but keep the pace of the first: a cat of one size in one place, and what is around it changes. The user's remarks on the third: a white background, no circles, the cat exactly in the middle, a voice of a cat and not of a grown man, a joke that is clear at the first time, and things and the cat must have weight. There are no calls to action and no address in the videos, the user attaches the link themselves.

The second video is built with the same commands from `.claude/art/reel-2`, only `play.swift` is taken from `../reel`. The wardrobe and the caption in it are made for 23 things: if there are more, `reel.html` stops with an error.

On Windows: `npm run tauri build`, the installer is in `target/release/bundle/nsis/`, it needs the Visual Studio Build Tools.

On Linux the app does not build, but the types for macOS are checked: `rustup target add aarch64-apple-darwin`, then `CC_aarch64_apple_darwin=true AR_aarch64_apple_darwin=true cargo clippy -p desktop-cat --target aarch64-apple-darwin`. npm 9 fails on installing with `edgesOut`, npm 10+ is needed.

## Done when

- The table "December" holds on the user's Mac, and so do all points of "The cat and the window".
- YouTube puts on the headphones, a call and a notification do not.
- The order and the conditions change both in the window and in the file, and survive a restart.
- At rest the cat hardly loads the processor (the goal is up to 2 % of one core, mine).

## Left to the developer

The exact look of the settings, the structure of the modules, the texts.

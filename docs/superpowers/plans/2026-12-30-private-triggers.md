# Triggers inside a thing, and changing the app's things (0.7.0)

The user's request of 2026-12-30. What is marked (mine) they did not discuss.

## What the user asked for

- In the settings of a thing of one's own: a file whose triggers are private to that thing, edited without leaving the thing. All the triggers of a thing are set up on its page.
- A thing that is made gets the highest priority.
- The app's own things can be extended, with a button back to how they came. Not everything may be open to whoever does it. Burning is left out for now, only the simple things.
- A thing can be tied to any part except burning.
- The mask is not put on by Do Not Disturb by default.
- The documentation, the README and MCP follow.

## How

- **The file** is `things/<id>.lua` beside `things/<id>.json`: one script with up to 20 calls of `trigger` (mine). Whatever of them is on puts the thing on, there is nothing to pick (mine). The global `thing` is the thing itself; the script orders only that one about (mine). No other thing sees these triggers and the page "Triggers" does not list them.
- The engine tells of them apart (`Outcome::private`); the pages get `private` and the event `own:<id>` while any of them is on, and `worn` knows it.
- **Priority**: `Config::fit` and `Config::add` put a new line first.
- **Changed things**: `things/scarf.json`, the same format under the app's id. `DrawnId` is the id of any thing that may have a file: one's own, or one of the simple ones (`OnHead` and `OnNeck`). `app_things.json` has them as they came, made by the editor's `copyOf` and compared by a test, so that MCP can read them. The name stays the app's. The scarf goes on covering the eyes, the antlers keep the red nose.
- **Reset** takes away both files and puts the line in the list back to what it was (mine); the files can be restored like anything that was deleted.
- **What is locked** cannot be changed or copied, neither a thing nor a look, not over MCP either; it is a silhouette with when it opens (mine). A file for a locked thing is read, but the thing is worn only when it is open.
- The complex things of the app are left out as well: popcorn with its glasses, AirPods, headphones, mittens, the Wi-Fi sign, the USB stick, the mask, burning (the user's request: "popcorn and some other complex things"; which ones is mine).
- **The face**: a thing could be told to take the face, but nothing could hang on it, so a piece went to the head. A new hook `face` follows the eyes; a new thing first asks where it goes, and its first piece hangs there (mine). A thing may take several parts and hang its pieces on any of them.
- **Parts**: `desk` goes with the others and with pictures. Ticked, it brings the four colours of a keyboard, at first those of the usual one.
- `.kitty`: a new field `private`. A changed thing of the app travels as a thing of one's own.
- MCP: `save_trigger` takes `thing`, `save_thing`, `read`, `delete` (back to how it came) and `try_on` take the simple things of the app.

## Order of work

1. cat-core: `DrawnId`, `OwnFiles<K>`, `Script` with several triggers, the engine, `Config`, `.kitty`, MCP, texts.
2. src-tauri: state and commands.
3. Pages: `rules.ts`, drawing, the editor, the page of a thing, the list.
4. Documentation in eight languages, the site, README, CLAUDE.md.
5. Tests, build, a look at the window.

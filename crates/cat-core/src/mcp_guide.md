LittleKitty is a small pixel cat that sits on top of all windows and types along with the user. You can draw things for it to wear and write triggers that say when to wear them. The user talks Russian: give things, looks and triggers Russian names.

# How to work

1. `list`, and `read` one or two things to see how they are made. `preview` also draws the app's own things ("santa-hat", "crown", "parrot"): look at a few of them for the style.
2. Draw, look at it with `preview` in several poses and on both cats, and correct it until it looks right. `preview` takes a thing that is not saved yet.
3. `save_thing`, then `try_on` shows it on the live cat for 30 seconds.
4. If it should come by itself, `save_trigger`. You cannot connect them: ask the user to pick the trigger for the thing in Настройки → «Когда что надевать».

# A thing

JSON, only data:

{
  "format": 1,
  "name": "Лампа",
  "parts": ["top"],
  "colors": { "a": ["#f5d90a", "#ff990a"], "x": ["#000000", "#a1a1a1"] },
  "looks": [
    { "id": "usual", "name": "Обычный", "pieces": [{ "on": "head", "x": 4, "y": -3, "frames": [[".aaa.", "aaaaa", ".xxx."]] }] },
    { "id": "off", "name": "Погасла", "pieces": [{ "on": "head", "x": 4, "y": -3, "frames": [[".xxx.", "x...x", ".xxx."]] }] }
  ],
  "moves": [
    { "id": "goes-out", "from": "usual", "to": "off", "pieces": [{ "on": "head", "x": 4, "y": -3, "frames": [[".aaa.", "axxxa", ".xxx."], [".xxx.", "xaaax", ".xxx."]] }] }
  ]
}

- `parts`: the places it takes; two things cannot share one. "top" (head), "ears", "face", "neck", "paws", "side" (beside the keyboard), or "desk" alone.
- `colors`: one letter each, "#rrggbb" for the black cat and for the white one. Outlines are black on the black cat and grey "#a1a1a1" on the white one. At most 24.
- `looks`: 1 to 12, the first is the usual one. Ids are lowercase Latin letters, digits and hyphens. A look may have its own `colors` for some of the letters: that is how to make variants of one picture.
- `pieces`: pictures, at most 12 in a look. Rows are strings of letters, all as long as each other, "." is empty. `on` is what a piece hangs on and follows in every pose; `x` and `y` are from its corner. `"behind": true` puts it behind the cat.
- `frames`: 1 to 24 of 100 ms each, played round and round. With `"by": "fill"` in the look they show an amount instead: the first is empty, the last is full.
- A piece on the neck may have `lying`: a picture for the cat with its chin on the keyboard.
- `moves` play once. With `from` and `to` they are the passage between two looks, without them a trigger plays them by their id.
- A keyboard, "desk", has no pieces, only colours: "o" outline, "k" between the keys, "K" keys, "P" the key that is down.
- Putting on and taking off is animated by the app: the thing comes from above and goes up again.

# The canvas

22 columns, 31 rows. The black cat that sits, with the row numbers; # outline, o and : fur, = whiskers, + eyes, * nose, the last five rows are the keyboard:

 0 ......................
 … rows 0 to 9 are free: there is room for ten rows above the head
10 ...###.....###........
11 ...#oo#####oo#........
12 ...#::ooooo::#........
13 ...#:ooooooo:#........
14 ...#ooooooooo#........
15 ..=#ooooooooo#=.......
16 ...#oo+ooo+oo#........
17 ..=#:ooo*ooo:#=.......
18 ....#:ooooo:#.....##..
19 ...#:ooooooo:#...#oo#.
20 ...#ooooooooo#..#oo#..
21 ..#:ooooooooo:#.#oo#..
22 ..#:ooooooooo:#.#oo#..
23 ..#:oo##o##oo:##ooo#..
24 ..#:o#oo#oo#o:#:oo#...
25 ...#:#::#::#:#:::#....
26 #################.....
27 #%@%@%@%@%@%@%@%#.....
28 #@@@@@@@@@@@@@@@#.....
29 #%@%@%%%%%%%@%@%#.....
30 #################.....

Corners (column, row): head 2,10; ear-left 2,10; ear-right 10,10; neck 2,18; paw-left 5,23; paw-right 8,23; side 17,26. So on the head `x: 1, y: 0` is the left ear's outline, and `y: -3` begins three rows above the ears. The middle of the head is `x: 6`.

What the app sees to, whatever a file says: the cells next to the eyes stay free, the paws are over everything, nothing on the neck lies over the keyboard, nothing moves while the cat sleeps, nothing leaves the canvas.

Style: one-cell outline, few flat colours, no shading beyond one darker tone, no text. Small is better than big. Quiet animation: a few cells that change, not the whole thing.

# A trigger

A Lua file. It calls `trigger(name, function)` once; the function is asked about once a second and answers true while the things it was picked for should be worn.

trigger("Поздно и играет музыка", function()
  return system.clock.hour >= 23 and system.media.playback == "playing"
end)

- system.clock: year, month, day, hour, minute, second, weekday (1 is Monday), uptime
- system.network.online; system.media.playback "none" | "playing" | "paused", .medium "sound" | "video", .fullscreen
- system.apps.running(id), system.apps.front: ids like "com.spotify.client" on macOS, "Spotify.exe" on Windows
- system.battery: level 0 to 1 and charging, nil without one; system.screen.locked, system.drive.present, system.airpods.connected, system.focus: true, false or nil if unknown
- on(event, function): app.opened, app.closed (with the id of the app), network.lost, network.back, drive.in, drive.out, screen.locked, screen.unlocked
- after(seconds, function): once, later
- cat.thing(id):look(look) changes the look, look(nil) gives back the usual one; :play(move); :fill(0 to 1); :worn()
- print(…) shows in the settings
- Of the standard library: math, most of string, table and utf8, no patterns, no pcall, no metatables. No files, network, keys or clipboard. 50 ms and 4 MB a call.

A trigger that dims the lamp when the network is gone:

local lamp = cat.thing("my-lampa")
on("network.lost", function() lamp:look("off") end)
on("network.back", function() lamp:look(nil) end)
trigger("Лампа", function() return true end)

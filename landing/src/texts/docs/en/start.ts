import type { Group } from ".."

export const start: Group = {
  title: "Get started",
  pages: [
    {
      slug: "",
      title: "Introduction",
      lead: "Everything the cat wears, and every reason to wear it, can be your own. Draw things in JSON, write events in Lua, and put them together.",
      blocks: [
        { demo: "coding" },
        "This cap is not a part of the app. It is two files: `my-cap.json` is the drawing, and `my-coding.lua` says when to wear it. Choose another app above the code, and the cat takes the cap off.",
        { h2: "Things and triggers", id: "kinds" },
        "There are two kinds of extensions, and each one is a single file.",
        {
          list: [
            "A thing is what the cat wears or has beside it: a hat, a scarf, a mug, a keyboard. It is a JSON file with pictures and colors, and there is nothing in it that could run. See [the thing file](things).",
            "A trigger is an event: “the code editor is in front”, “it is lunchtime”, “the battery is low”. It is a small Lua script that answers `true` while this is so. See [how triggers work](triggers).",
          ],
        },
        "You connect them in the settings: choose one or more triggers for a thing, and the cat wears it while at least one of them is on. One trigger can serve several things. Or give a thing [triggers of its own](private-triggers), right on its page.",
        "A trigger can do more than dress the cat. Through [cat.thing](cat-thing) it changes the look of a thing, plays a movement or shows how full it is.",
        { h2: "How the cat gets dressed", id: "dressed" },
        "The settings have a list, “What to wear when”. About once a second the app goes through it from top to bottom and puts a thing on if both are true:",
        {
          list: [
            "at least one of its triggers answers `true`;",
            "nothing above it in the list has already taken its place on the cat: the head, the ears, the face, the neck, the paws, the keyboard or the place beside it.",
          ],
        },
        "So the order decides who wins. While music plays the cat wears its headphones, and the hat waits, because the headphones are higher and also take the head.",
        "Out of the box your own things are on top, then come those that you choose yourself, below them AirPods, the headphones and the like, and the seasonal ones last. So the ushanka you have chosen stays on at New Year too. You can move any of them.",
        { h2: "What you do not need", id: "nothing-to-build" },
        {
          list: [
            "No build and no restart. Save a file in any editor, and the app reads it again within a second.",
            "No package and no account. A thing with its triggers is saved as one [.kitty file](kitty), and you can send it to anyone.",
            "No code at all for simple conditions. There is [a form](trigger-form) for apps, for the date and time and for the battery, and it writes the Lua for you.",
          ],
        },
        { h2: "What a script cannot do", id: "safe" },
        "Scripts control only the cat. They do not see your keys, the clipboard, files, window titles or the network. Each one runs apart from the others, with 50 ms for a call and 4 MB of memory, so a mistake in it stops nothing but itself. The details are in [The language and its limits](library).",
        { h2: "Where to go next", id: "next" },
        { cards: ["quick-start", "triggers", "things", "recipes"] },
      ],
    },
    {
      slug: "quick-start",
      title: "Quick start",
      lead: "Draw a hat, write a trigger of three lines and see it on your own cat. It takes about five minutes.",
      blocks: [
        { h2: "In the app", id: "in-the-app" },
        {
          steps: [
            { title: "Open the settings", blocks: ["Right-click the cat, press “Menu” and choose “Settings…”. The same menu opens from the icon by the clock."] },
            {
              title: "Draw a thing",
              blocks: [
                "Open “My things”, press “New thing” and choose “Head”. Draw something above the head: the live cat beside the canvas shows how it sits. The thing is saved by itself after the first change.",
                "Not in the mood for drawing? Press “From a ready one” and change its colors.",
              ],
            },
            {
              title: "Write a trigger",
              blocks: [
                "Open “Triggers”, press “New trigger”, then “Write code”. Put this in and press “Save”:",
                { example: "coding.lua", file: "my-coding.lua" },
                "The two systems call apps differently: VS Code is `com.microsoft.VSCode` on macOS and `code.exe` on Windows. The code on these pages is for the system you are on. [system.apps](system-apps) shows how to find out the name of any app.",
              ],
            },
            { title: "Put them together", blocks: ["Go back to your thing, click “Add a trigger” and pick “Coding”."] },
            { title: "Try it", blocks: ["Switch to VS Code, and within a second the cat puts the thing on. Switch to another app, and it takes it off."] },
          ],
        },
        { h2: "With your own editor", id: "with-files" },
        "The same with files. The folder of the app:",
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          steps: [
            { title: "Save the drawing", blocks: ["Put this into the folder `things`:", { example: "party.json", file: "things/my-party.json" }] },
            { title: "Save the trigger", blocks: ["And this into the folder `triggers`:", { example: "hello.lua", file: "triggers/my-hello.lua" }] },
            {
              title: "Connect them",
              blocks: [
                "Both have shown up in the settings by now. Choose the trigger “Hello” for the thing there, or do it in `config.json`: the app has already added a line for the thing, and all it needs is the trigger.",
                { code: '{ "id": "my-party", "parts": ["top"], "when": ["my-hello"] }', lang: "json", file: "config.json, in the list \"accessories\"" },
              ],
            },
          ],
        },
        { note: "Does the cat still not wear it? Something higher in the list may have taken its place. The page of the thing says what. More of this in [Troubleshooting](troubleshooting)." },
        { h2: "What now", id: "next" },
        { cards: ["trigger", "pieces", "animation", "mcp"] },
      ],
    },
    {
      slug: "files",
      title: "Files and folders",
      lead: "Where your things and triggers are kept, what they may be called and when the app reads them.",
      blocks: [
        { h2: "The folder", id: "folder" },
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          code: "com.lixelv.desktop-cat/\n├── config.json          what to wear when, and all the settings\n├── things/\n│   ├── my-cap.json      a thing\n│   ├── my-cap.lua       the triggers of this thing only\n│   ├── scarf.json       a changed thing of the app\n│   └── before/          the previous version of each thing\n└── triggers/\n    ├── my-coding.lua    a trigger\n    └── before/          the previous version of each trigger",
          lang: "text",
          file: "The folder",
        },
        { h2: "Names are ids", id: "names" },
        "The name of a file without its ending is the id of the thing or the trigger. An id begins with `my-`, and after that it has 1 to 60 lowercase Latin letters, digits and hyphens. Files with other names are left alone. There are two exceptions, both in `things`: `my-cap.lua` has the [triggers of one thing](private-triggers), and a file such as `scarf.json` is a [changed built-in thing](change-builtin).",
        "By the id a script finds a thing, `cat.thing(\"my-cap\")`, and `config.json` finds a trigger, `\"when\": [\"my-coding\"]`. What the settings show is another name, the one inside the file, and that can be in any language.",
        { note: "When you make something in the settings, the app takes the id from its name. It stays the same if you change the name later, so scripts do not lose it. The page of a trigger or a thing uses the same file, so you can work in both places." },
        { h2: "When a change is seen", id: "reload" },
        "The app looks at the folders about once a second.",
        {
          list: [
            "A changed trigger begins anew: its variables are empty again, and what it told things is forgotten.",
            "A changed thing is redrawn on the cat at once.",
            "A thing with a mistake in the file does not disappear: the cat wears the last good version, and “My things” shows what is wrong.",
            "A trigger with a mistake stops and is off, and “Triggers” shows the line.",
          ],
        },
        { h2: "Previous versions", id: "before" },
        "Before Claude Code changes one of your files, and before you delete one in the settings, the app keeps a copy in the folder `before`, one for each id. “Go back to the previous version” and “Restore” in the settings bring it back. What you change in your own editor is not kept there, so use git if you want the whole history.",
        { h2: "How many and how large", id: "limits" },
        { rows: [["100", "triggers, up to 64 KB each"], ["200", "things, up to 256 KB each"]] },
      ],
    },
    {
      slug: "config",
      title: "config.json",
      lead: "All the settings in one file. The settings window writes it, and you can edit it by hand too.",
      blocks: [
        {
          code: '{\n  "language": "system",\n  "color": "system",\n  "size": "normal",\n  "accessories": [\n    { "id": "headphones", "parts": ["ears", "top"], "when": ["audio-playing"], "style": "mono" },\n    { "id": "my-cap", "parts": ["top"], "when": ["my-coding", "my-weekend"] },\n    { "id": "none", "parts": ["ears", "top", "face", "paws", "neck", "fire", "desk", "side"], "when": ["always"] }\n  ]\n}',
          lang: "json",
          file: "config.json, shortened",
        },
        "An edit is seen within a second. If there is a mistake in the file, the app does not write over it: the cat stays dressed by the last good version, and the settings say what is wrong. What you leave out is as by default, and a field that the app does not know is a mistake.",
        { h2: "accessories", id: "accessories" },
        "The list “What to wear when”, from the most important to the least. A line of it:",
        {
          api: [
            ["id", "string", "a thing: one of the [built-in ones](builtin-things) or your own"],
            ["parts", "string[]", "the places it takes. For your own things the app fills it in from the file of the thing"],
            ["when", "string[]", "triggers: [built-in](builtin-triggers) or your own. Any of them is enough. An empty list means never"],
            ["style?", "string", "the look it has, one of its [looks](looks). Without it, the first one"],
            ["styles?", "object", "other looks for some of the triggers: `{ \"new-year\": \"red\" }`"],
          ],
        },
        "The line `none` has to be there, with `always` as its only trigger. Nothing below it is worn, so it is a good place for things you want to keep but not see.",
        { note: "A new thing of yours gets its line by itself, at the very top, so it wins over everything else. It has no triggers yet, and you only fill in `when`. The [triggers of one thing](private-triggers) are not named here: they work anyway." },
        { h2: "The other fields", id: "fields" },
        {
          api: [
            ["language", '"system" | "en" | "ru" | "de" | "es" | "fr" | "ja" | "zh" | "ko"', "of the app itself"],
            ["color", "string", "`system`, `black`, `white`, `ginger`, `calico`, `siamese`, `ragdoll` or `chinchilla`"],
            ["size", '"small" | "normal" | "large"', "3, 4 or 6 points in a cell"],
            ["clickThrough", "boolean", "the mouse does not notice the cat. `false` by default"],
            ["autostart", "boolean", "start with the system. `true` by default"],
            ["clipboard", "boolean", "the cat holds what you have copied. `true` by default"],
            ["hidden", "boolean", "nobody else sees the cat in recordings and shared screens. `false` by default"],
            ["audio.ignore", "string[]", "ids of apps whose sound is not music"],
            ["triggersOff", "string[]", "your triggers that are switched off"],
            ["outfits", "object[]", "saved outfits: a `name`, a `color` and a list `accessories` each. Up to 12"],
            ["mcp", "boolean", "whether [Claude Code](mcp) may work with your things. `false` by default"],
          ],
        },
      ],
    },
  ],
}

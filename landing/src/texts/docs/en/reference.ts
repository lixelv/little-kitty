import type { Group } from ".."

export const reference: Group = {
  title: "Reference",
  pages: [
    {
      slug: "builtin-things",
      title: "Built-in things",
      lead: "What the app brings with it: the ids for scripts and `config.json`, and the looks that each thing has.",
      blocks: [
        { h2: "Usage", id: "usage" },
        "Use the id in [cat.thing](cat-thing), and in the list `accessories` of [config.json](config).",
        { code: 'cat.thing("headphones"):look("retro")\ncat.thing("santa-hat"):worn()', lang: "lua" },
        { h2: "All things", id: "all" },
        { show: "things" },
        { h2: "Good to know", id: "notes" },
        {
          list: [
            "A thing that typing has not opened yet is not worn, and a look that is not open is drawn as the first one.",
            "Those that begin with `fire-` are what the cat does when you type fast.",
            "They have no movements for `:play()`. The simple ones for the head and the neck can be [changed](change-builtin), the others cannot.",
          ],
        },
      ],
    },
    {
      slug: "builtin-triggers",
      title: "Built-in triggers",
      lead: "The app’s own events are scripts with the same API. Here they are, whole.",
      blocks: [
        "In `config.json` they are called by their ids, without `my-`. To change one, open it in “Triggers” and press “Make a copy”.",
        { h2: "All triggers", id: "all" },
        { show: "triggers" },
        { h2: "Good to know", id: "notes" },
        {
          list: [
            "The longest one, `offline`, is also a good example of how to control a thing: it makes the Wi‑Fi sign go out and light up again.",
            "On Windows `airpods-connected`, `focus` and `screenshot` are never on.",
            "If several of the triggers with their own looks are on, the one with fewer days in a year counts.",
          ],
        },
      ],
    },
    {
      slug: "limits",
      title: "Limits",
      lead: "All the numbers in one place.",
      blocks: [
        { h2: "Scripts", id: "scripts" },
        {
          rows: [
            ["100", "triggers of your own"],
            ["20", "triggers in the file of one thing"],
            ["64 KB", "for a file"],
            ["1–60", "characters in the name of a trigger"],
            ["50 ms", "for one call"],
            ["4 MB", "of memory"],
            ["32", "listeners with [on](on)"],
            ["32", "functions waiting in [after](after)"],
            ["64", "orders to things at a time"],
            ["20 × 200", "lines and characters kept from [print](print)"],
          ],
        },
        { h2: "Things", id: "things" },
        {
          rows: [
            ["200", "things of your own"],
            ["256 KB", "for a file"],
            ["1–40", "characters in the name of a thing or a look"],
            ["24", "colors"],
            ["1–12", "looks"],
            ["24", "movements"],
            ["12", "pieces in a look or a movement"],
            ["1–24", "frames in a piece"],
            ["22 × 31", "cells in a picture"],
            ["40", "cells from the corner, for `x` and `y`"],
          ],
        },
        { h2: "Everything else", id: "else" },
        {
          rows: [
            ["1–60", "characters in an id after `my-`"],
            ["2 MB, 20", "the size of a [.kitty file](kitty) and the triggers in it"],
            ["12", "saved outfits"],
            ["1 s", "how often files are read and triggers are asked"],
          ],
        },
      ],
    },
    {
      slug: "troubleshooting",
      title: "Troubleshooting",
      lead: "What to look at when the cat does not do what you want.",
      blocks: [
        { h2: "The cat does not wear the thing", id: "not-worn" },
        {
          steps: [
            { title: "Is the trigger on?", blocks: ["Open it in “Triggers”: the page says whether it is on now. If there is a mistake, it is there too."] },
            { title: "Is it chosen for the thing?", blocks: ["A trigger by itself puts nothing on. Open the thing and look at its triggers. Those [of this thing only](private-triggers) need not be chosen."] },
            { title: "Is the place free?", blocks: ["Something higher in the list may have taken the same part of the cat. The page of the thing says what. Move your thing up in “What to wear when”."] },
            { title: "Is it above “Nothing”?", blocks: ["What is below this line is never worn."] },
          ],
        },
        "“Try it on” helps to tell the two sides apart: if the thing is seen then, the drawing is fine, and the matter is in the trigger or in the order.",
        { h2: "The file does not show up", id: "no-file" },
        {
          list: [
            "Its name begins with `my-`, and after that there are only lowercase Latin letters, digits and hyphens.",
            "It ends in `.lua` and is in the folder `triggers`, or it ends in `.json` and is in `things`.",
            "Your editor has not added `.txt` to it.",
          ],
        },
        { h2: "A trigger never turns on", id: "never-on" },
        "Print what it sees and look under its code:",
        { example: "log.lua", file: "my-log.lua" },
        {
          list: [
            "The id of the app is written just as `system.apps.front` prints it, with the same large and small letters.",
            "`system` is read inside the function, not at the top of the file. See [How triggers work](triggers#fresh).",
            "The field is known on your system: [some](system-more#macos) are only on macOS.",
          ],
        },
        { h2: "Mistakes in scripts", id: "script-errors" },
        "They are shown on the page of the trigger, with the line. The script stands still until you change the file or turn it off and on.",
        {
          rows: [
            ["The file does not call trigger(name, function).", "every file needs [trigger](trigger)"],
            ["trigger can be called only once in a file", "make a file for each event, or keep them all in the [file of one thing](private-triggers)"],
            ["trigger can be called only while the file is read, not later", "call it at the top of the file, not inside `after` or `on`"],
            ["the triggers of “my-mug” can only control “my-mug”", "for other things make a trigger on the page “Triggers”"],
            ["the trigger's function must return true or false, but it returned …", "compare with something, so that there is a `true` or a `false`"],
            ["there is no event “…”", "a slip in the name. The [list of events](on#events) is short"],
            ["the script takes too long, it has 50 ms at a time", "a loop does not end"],
            ["The script ran out of memory: 4 MB is the most.", "a table or a text grows all the time"],
            ["attempt to index a nil value (field 'battery')", "this computer has no battery: check for `nil` first"],
            ["attempt to call a nil value", "there is no such function here. See [what there is](library#there)"],
          ],
        },
        { h2: "Mistakes in things", id: "thing-errors" },
        "They are shown in “My things”. While there is one, the cat wears the last good version.",
        {
          rows: [
            ["row 2, cell 5: there is no color “q” in colors", "a letter in the picture has no color. For an empty cell write a dot"],
            ["“p”: “#fff” is not a color, it must be like #ff990a", "all six digits are needed"],
            ["from and to only go together", "a [transition](animation#transitions) needs both looks"],
            ["colors: the keyboard has no color “P”, it needs o (outline), …", "a [keyboard](keyboards) needs all four colors"],
            ["format 2 is unknown to this version, it must be 1", "the thing was made for a newer version of the app"],
          ],
        },
        { h2: "The script says that there is no thing", id: "notes" },
        "Lines such as “there is no thing “my-lmap”” under the code are not mistakes: the script goes on. Compare the id with the name of the file.",
        { h2: "Something else", id: "else" },
        "Open an issue on [GitHub](https://github.com/lixelv/little-kitty/issues). Add the file and what the app says.",
      ],
    },
  ],
}

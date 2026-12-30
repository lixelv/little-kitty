import type { Group } from ".."

export const share: Group = {
  title: "Share",
  pages: [
    {
      slug: "kitty",
      title: ".kitty files",
      lead: "One file with a thing and its triggers. Send it to a friend, and their cat can wear it too.",
      blocks: [
        { h2: "Save", id: "save" },
        "Open the thing in “My things” and press “Save as a file”. The file appears in Downloads. In it are:",
        {
          list: [
            "the thing itself, with all its looks and movements;",
            "the [triggers of this thing only](private-triggers);",
            "your triggers that are chosen for it;",
            "your triggers that control it with [cat.thing](cat-thing), chosen or not.",
          ],
        },
        "Built-in triggers are not copied, only named: everybody has them.",
        { h2: "Open", id: "open" },
        "Double-click the file, drop it on the settings window or press “Open a file”. Before anything is added you see the picture and all the code. Nothing runs until you press “Add”.",
        { h2: "What happens to the names", id: "names" },
        "If you already have a thing or a trigger with the same id, the new one gets another id, and the scripts in the file are changed to match. Nothing of yours is overwritten.",
        "The condition “Always” does not come with the file, so a new thing does not take the place of what the cat has on. Its other triggers do.",
        { h2: "Limits", id: "limits" },
        { rows: [["2 MB", "for a file"], ["20", "triggers of your own in it"]] },
        { h2: "Is it safe?", id: "safe" },
        "A thing is only a picture. A trigger controls only the cat: it has no way to your keys, files or the network. See [The language and its limits](library#privacy).",
        { note: "If your thing depends on an app, think of those who have the other system: `com.spotify.client` on macOS is `spotify.exe` on Windows. Ask for both and join them with `or`." },
      ],
    },
    {
      slug: "mcp",
      title: "Claude Code",
      lead: "LittleKitty is also an MCP server, so Claude Code can draw a thing, look at it and try it on your cat.",
      blocks: [
        { h2: "Connect", id: "connect" },
        {
          steps: [
            { title: "Allow it", blocks: ["In the settings open “Advanced” and turn on “Let it draw things and write triggers”. It is off by default."] },
            { title: "Add the server", blocks: ["Copy the command from the same place and run it in a terminal, on Windows in PowerShell. If the app is where the installer puts it, the command is:", { mac: 'claude mcp add --scope user littlekitty -- "/Applications/LittleKitty.app/Contents/MacOS/LittleKitty" mcp', windows: 'claude mcp add --scope user littlekitty -- "$env:LOCALAPPDATA\\LittleKitty\\LittleKitty.exe" mcp', lang: "bash" }] },
            { title: "Ask for something", blocks: ["“Draw my cat a wizard hat with stars that twinkle, and let it wear it after midnight.”"] },
          ],
        },
        "The app has to be running: the server passes everything on to it.",
        { h2: "Tools", id: "tools" },
        {
          rows: [
            ["guide", "the format of things and the Lua API, for the model to read first"],
            ["list", "your things and triggers, what is wrong with them, and which of the built-in things can be changed"],
            ["read", "one file"],
            ["save_thing", "checks a thing and saves it"],
            ["save_trigger", "checks a trigger, runs it on made-up data and saves it: for any thing or [for one only](private-triggers)"],
            ["preview", "a picture of the thing on cats: in any pose, look or color, by frames too"],
            ["try_on", "puts it on your cat for 30 seconds"],
            ["delete", "deletes a thing or a trigger, or brings a built-in thing back to how it came"],
          ],
        },
        "`preview` is what makes it work well: the model sees what it has drawn and corrects it.",
        { h2: "What it can reach", id: "reach" },
        {
          list: [
            "Only your own things and triggers, and the [simple built-in things](change-builtin) that are open. It does not change the settings.",
            "It learns nothing about your keys, the clipboard, open apps or the state of the computer.",
            "Before it changes or deletes a file, the app keeps the previous version. “Restore” brings it back.",
            "It works through a local socket that only your user can open. No port is opened, and with the switch off there is no socket either.",
          ],
        },
        { h2: "Other programs", id: "others" },
        "The server speaks MCP through stdin and stdout, so other programs that support this should be able to use it too. The command is the same path with the word `mcp` after it. Nobody has tried it with other programs yet.",
      ],
    },
  ],
}

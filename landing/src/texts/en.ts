import type { Rarity } from "@app/rules"

import type { Trick } from "@/components/cat"

interface Fact {
  title: string
  text: string
}
interface Try {
  /** What to do with a mouse and a keyboard. */
  mouse: string
  /** And with a finger, where that is possible. */
  touch?: string
  what: string
}

export const en = {
  language: "Language",
  /** Between two sentences that are put together from parts. */
  stop: ". ",
  docs: "Docs",
  copy: "Copy",
  copied: "Copied",
  toDark: "Dark theme",
  toLight: "Light theme",

  lead: "A cat that lives on your computer.",
  needs: {
    mac: "Free. It needs macOS 14.2+ and Apple Silicon.",
    windows: "Free. It needs 64-bit Windows 10 or 11.",
    either: "Free. It needs a computer: macOS 14.2+ and Apple Silicon, or 64-bit Windows 10 or 11.",
  },
  version: (version: string) => `Version ${version}.`,
  news: "What’s new",
  download: (system: string) => `Download for ${system}`,
  cat: "A pixel cat at a keyboard",
  done: "done",
  tricks: {
    type: { mouse: "Type", touch: "Tap the keyboard", what: "The paws hit the keys together with you." },
    look: { mouse: "Move the pointer", what: "The cat follows it with its eyes." },
    ear: { mouse: "Press a mouse button", what: "The ear on the same side goes down." },
    pet: { mouse: "Pet its head", what: "Move the pointer to and fro, and the cat closes its eyes." },
    burn: { mouse: "Type fast", touch: "Tap fast", what: "In a few seconds it catches fire." },
  } as Record<Trick, Try>,
  burnSnow: "In a few seconds it starts to snow.",

  coats: { title: "Seven cats to choose from", lead: "All of them are alive, and all are there from the start. Move the pointer over them or type something.", more: "The cat can also be black or white along with the theme of your system." },
  faces: {
    title: "Fifteen emotions",
    lead: "Right-click the cat, and it shows them. Drag out any of them and drop it into a chat.",
    more: "The sticker is the same cat that you have: its color, its things and even the fire. A sticker is still and has a transparent background; switch to GIF, and it moves.",
  },
  films: {
    title: "Watches and listens with you",
    lead: "Start a film full screen, and the cat gets popcorn. Pause it, and the cat waits too.",
    what: "What plays",
    film: { name: "Full-screen film", playing: "The cat has 3D glasses and a bucket of popcorn. It eats slowly, while you are not typing.", paused: "The glasses are up, the popcorn waits. Go on watching, and so will the cat." },
    music: { name: "Music", playing: "The cat has headphones on. It does not take calls and notifications for music.", paused: "The music has stopped, and the headphones are off." },
    pause: "Pause",
    resume: "Resume",
  },
  clipboard: {
    title: "Holds what you have copied",
    lead: "A file, a folder or a note with text is in its paws at once. Try it right here.",
    more: "In the app you can also drag the file or text out of the paws to where you need it. On Windows you can drop only files on the cat; it sees text when you copy it.",
    copy: "Copy",
    kinds: { file: "A file", files: "Several files", text: "Text" },
    andPaste: "And paste",
    paste: "Paste",
    hides: "In a few seconds the cat hides it behind its back.",
    point: "Point at the paws, and it takes it out.",
    drop: "Drag your own file or selected text onto the cat, and it catches it. This page does not read them or send them anywhere.",
  },
  fitting: {
    title: "Changes clothes by itself",
    lead: "The cat notices holidays, seasons, music and films. Try on everything it has.",
    more: "In the app all the colors of the cat, the seasonal things, the mask, the headphones, the AirPods, the popcorn, the snow and the red flame are there from the start. You choose what it wears and when in the settings.",
    on: "On:",
    burns: "When you type fast:",
    nothing: "nothing",
    /** What it wears, as one phrase. */
    list: (names: readonly string[]) => new Intl.ListFormat("en-GB").format(names),
    type: "Type fast",
    events: "What is going on",
    eventsHint: "The cat puts on what belongs to it by itself. Calls and notifications are not music, and it notices AirPods and Do Not Disturb only on a Mac.",
  },
  extend: {
    title: "Fully extensible",
    lead: "Draw your own accessories, write your own events. An event is a few lines of Lua: while the function answers true, the cat wears the thing.",
    example: "Example",
    examples: { coding: "Code editor", battery: "Battery", lamp: "Network" },
    try: {
      coding: "Bring another app to the front:",
      battery: "The computer is unplugged. Change the charge:",
      lamp: "Turn the network off and on again:",
    },
    network: { on: "Online", off: "Offline" },
    file: "File",
    more: "These files work in the app just as they are. The app reads a changed file again within a second, with no build and no restart.",
    facts: [
      { title: "Your own accessories", text: "Draw them cell by cell in the editor, or write the JSON yourself: frames, looks, transitions, a keyboard in your colors. The app fits them to the cat in every pose. The simple things that came with it can be redrawn too, and one button brings them back." },
      { title: "Your own events", text: "An app in front, the time, the battery, the network, music, a USB stick. Put a condition together from a list, or write it in Lua. The built-in events are the same kind of scripts, and you can copy any of them. A thing can also keep triggers of its own, right beside the drawing." },
      { title: "One file to share", text: "A thing and its scripts are saved as a single .kitty file. Whoever opens it sees the picture and the code first, and nothing runs until they add it." },
      { title: "Claude Code can do it too", text: "Turn on the built-in MCP server and ask for a thing in words. Claude Code draws it, looks at how it sits on the cat and writes the trigger." },
    ] as Fact[],
    docs: "Read the documentation",
  },
  prizes: {
    title: "New things come in a box",
    lead: "The more you type, the more things the cat has. Choose one and see how it gets it.",
    more: "Only the time when you really type counts: 20 key presses in a minute make a whole minute, and you cannot earn more than that. Other colors and looks come separately. Don’t want to wait? You can open everything at once in the settings.",
    tiers: {
      common: { name: "Common", one: "A common thing" },
      rare: { name: "Rare", one: "A rare thing" },
      epic: { name: "Epic", one: "An epic thing" },
      legendary: { name: "Legendary", one: "A legendary thing" },
    } as Record<Rarity, { name: string; one: string }>,
    /** "15 minutes", "1.5 hours", "55 hours". */
    lasting: (minutes: number) => (minutes < 60 ? `${minutes} minutes` : `${(minutes / 60).toLocaleString("en")} ${minutes === 60 ? "hour" : "hours"}`),
    after: (lasting: string) => `after ${lasting} of typing`,
    arrived: (one: string, after: string) => `${one}, ${after}.`,
    /** "15 minutes to 2 hours", but "4 to 14 hours". */
    between: (from: number, to: number) => `${from < 60 ? `${from} minutes` : from / 60} to ${to / 60} hours`,
    choose: "Choose a thing, and the cat gets it in a box.",
    again: "Again",
  },
  more: {
    title: "And also",
    lead: "Small things that you notice when you live with it.",
    facts: [
      { title: "Falls asleep", text: "After a minute with nothing to do the cat yawns and lies down, and at night even sooner. It stays awake while music or a film plays." },
      { title: "Hangs by the scruff", text: "Pick it up and carry it wherever you like. It remembers the place." },
      { title: "Takes off one AirPod", text: "Take an AirPod out of your ear, and the cat takes off the same one. Only on a Mac, and it needs the Bluetooth permission." },
      { title: "Dresses for the occasion", text: "For every event you can choose a thing and its color: for New Year, say, the mittens are red." },
      { title: "Keeps your USB stick", text: "Plug one in, and it shows up beside the keyboard. Click it, and it opens." },
      { title: "Tells you when the network is gone", text: "A neon Wi‑Fi sign goes out and falls askew on its head. When the network is back, the sign turns green and flies away." },
      { title: "Remembers outfits", text: "Dress it for work and for home, save both under a name and change them with one click in the menu." },
      { title: "Purrs out loud", text: "Quietly, while you pet it. It is silent during music, videos and calls. You can turn the sound off." },
      { title: "Comes in many forms", text: "Three sizes, and six keyboards besides the regular one. You can also hide it from those you share your screen with." },
      { title: "Stays out of the way", text: "Turn on “Let clicks through”, and the mouse reaches the windows below it. It starts with the system, and you can turn that off too." },
      { title: "Updates itself", text: "It notices a new version and installs it when you press “Update”." },
    ] as Fact[],
  },
  privacy: {
    title: "Everything stays on your computer",
    lead: "To type along with you, the cat has to know which key is pressed.",
    facts: [
      { title: "Key presses are not saved", text: "The cat learns of a key press, moves a paw and forgets it. No key, no word and no count of them gets into a file. It writes down only how many minutes you have typed and what that has opened." },
      { title: "Passwords you type", text: "When you type a password, a Mac hides the keys from the cat too." },
      { title: "Key presses do not go online", text: "The app goes online only for a new version: it asks GitHub whether there is one, and downloads it if you press “Update”. This page does not send what you type here anywhere either." },
      { title: "Nobody listens to the sound", text: "The cat only asks the system what plays, music or a video, and whether it is paused. It does not record the sound or learn any titles." },
      { title: "What you copy goes nowhere", text: "The cat only looks at what it is: a file, a picture, several files or text. It takes the contents only when you drop them on it or drag them out of its paws, and they stay on your computer. The text on the note cannot be read. One checkbox turns all of this off." },
      { title: "Passwords from a manager", text: "If a password manager has marked what you copied as a password, the cat does not show it or read it." },
    ] as Fact[],
  },
  install: {
    title: "How to move it in",
    lead: "A couple of steps, and it sits on top of all windows. Drag it wherever you like: it remembers the place.",
    system: "System",
    mac: [
      { title: "Drag it to Applications", text: "Open the file you have downloaded and move LittleKitty to the Applications folder." },
      { title: "Allow the first start", text: "Apple has not checked this app, so macOS refuses to open it at first. Close the warning, go to System Settings, Privacy & Security, and press “Open Anyway” at the bottom. You do this once." },
      { title: "Turn on Input Monitoring", text: "It is in Privacy & Security too. Without it the cat lives and follows the pointer, but does not type." },
    ] as Fact[],
    windows: [
      { title: "Run the installer", text: "Open the downloaded file, LittleKitty-setup.exe. You do not need to be an administrator." },
      { title: "Allow the first start", text: "The app has no paid signature, so Windows may show a blue window with a warning. Click “More info”, then “Run anyway”." },
    ] as Fact[],
  },
}

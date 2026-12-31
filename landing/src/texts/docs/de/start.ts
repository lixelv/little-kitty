import type { Group } from ".."

export const start: Group = {
  title: "Erste Schritte",
  pages: [
    {
      slug: "",
      title: "Einführung",
      lead: "Alles, was die Katze trägt, und jeder Anlass dafür kann von dir sein. Zeichne Dinge in JSON, schreib Ereignisse in Lua und bring beides zusammen.",
      blocks: [
        { demo: "coding" },
        "Diese Kappe gehört nicht zur App. Sie besteht aus zwei Dateien: `my-cap.json` ist die Zeichnung, und `my-coding.lua` sagt, wann sie getragen wird. Wähle über dem Code eine andere App, und die Katze nimmt die Kappe ab.",
        { h2: "Dinge und Auslöser", id: "kinds" },
        "Es gibt zwei Arten von Erweiterungen, und jede ist eine einzige Datei.",
        {
          list: [
            "Ein Ding ist das, was die Katze trägt oder neben sich hat: ein Hut, ein Schal, eine Tasse, eine Tastatur. Es ist eine JSON-Datei mit Zeichnungen und Farben, und nichts darin kann ausgeführt werden. Siehe [die Datei eines Dings](things).",
            "Ein Auslöser ist ein Ereignis: „der Code-Editor ist vorne“, „es ist Mittagspause“, „der Akku ist schwach“. Er ist ein kleines Lua-Skript, das `true` antwortet, solange das so ist. Siehe [wie Auslöser funktionieren](triggers).",
          ],
        },
        "Verbunden werden sie in den Einstellungen: Wähle für ein Ding einen oder mehrere Auslöser, und die Katze trägt es, solange mindestens einer davon an ist. Ein Auslöser kann für mehrere Dinge gelten. Oder du gibst einem Ding [eigene Auslöser](private-triggers), direkt auf seiner Seite.",
        "Ein Auslöser kann mehr, als die Katze anzuziehen. Mit [cat.thing](cat-thing) ändert er das Aussehen eines Dings, spielt eine Bewegung ab oder zeigt, wie voll es ist.",
        { h2: "Wie die Katze angezogen wird", id: "dressed" },
        "In den Einstellungen gibt es die Liste „Was wann getragen wird“. Etwa einmal pro Sekunde geht die App sie von oben nach unten durch und zieht ein Ding an, wenn beides stimmt:",
        {
          list: [
            "mindestens einer seiner Auslöser antwortet `true`;",
            "nichts weiter oben in der Liste hat schon seinen Platz an der Katze eingenommen: Kopf, Ohren, Gesicht, Hals, Pfoten, Tastatur oder den Platz daneben.",
          ],
        },
        "Die Reihenfolge entscheidet also, wer gewinnt. Solange Musik läuft, trägt die Katze ihre Kopfhörer und die Mütze wartet, denn die Kopfhörer stehen weiter oben und brauchen auch den Kopf.",
        "Von Anfang an stehen deine eigenen Dinge oben, dann kommen die, die du selbst wählst, darunter AirPods, Kopfhörer und Ähnliches und zuletzt die Dinge der Jahreszeit. So bleibt die Uschanka, die du gewählt hast, auch zu Neujahr auf. Du kannst jedes Ding verschieben.",
        { h2: "Was du nicht brauchst", id: "nothing-to-build" },
        {
          list: [
            "Kein Build und kein Neustart. Speichere die Datei in einem beliebigen Editor, und die App liest sie innerhalb einer Sekunde neu ein.",
            "Kein Paket und kein Konto. Ein Ding wird mit seinen Auslösern als eine [.kitty-Datei](kitty) gespeichert, die du jedem schicken kannst.",
            "Für einfache Bedingungen gar keinen Code. Für Apps, für Datum und Uhrzeit und für den Akku gibt es [ein Formular](trigger-form), das das Lua für dich schreibt.",
          ],
        },
        { h2: "Was ein Skript nicht kann", id: "safe" },
        "Skripte steuern nur die Katze. Sie sehen weder deine Tasten noch die Zwischenablage, Dateien, Fenstertitel oder das Netzwerk. Jedes läuft getrennt von den anderen, mit 50 ms pro Aufruf und 4 MB Speicher, sodass ein Fehler nur das Skript selbst anhält. Die Einzelheiten stehen in [Die Sprache und ihre Grenzen](library).",
        { h2: "Wie es weitergeht", id: "next" },
        { cards: ["quick-start", "triggers", "things", "recipes"] },
      ],
    },
    {
      slug: "quick-start",
      title: "Schnellstart",
      lead: "Zeichne einen Hut, schreib einen Auslöser aus drei Zeilen und sieh dir beides an deiner eigenen Katze an. Das dauert etwa fünf Minuten.",
      blocks: [
        { h2: "In der App", id: "in-the-app" },
        {
          steps: [
            { title: "Einstellungen öffnen", blocks: ["Klick mit der rechten Maustaste auf die Katze, drück „Menü“ und wähle „Einstellungen…“. Dasselbe Menü öffnet sich über das Symbol neben der Uhr."] },
            {
              title: "Ein Ding zeichnen",
              blocks: [
                "Öffne „Meine Dinge“, klick auf „Neues Ding“ und wähle „Kopf“. Zeichne etwas über den Kopf: Die lebendige Katze neben der Zeichenfläche zeigt, wie es sitzt. Nach der ersten Änderung speichert sich das Ding von selbst.",
                "Keine Lust zu zeichnen? Drück „Aus einem fertigen“ und ändere die Farben.",
              ],
            },
            {
              title: "Einen Auslöser schreiben",
              blocks: [
                "Öffne „Auslöser“, drück „Neuer Auslöser“ und dann „Code schreiben“. Füg das hier ein und drück „Speichern“:",
                { example: "coding.lua", file: "my-coding.lua" },
                "Die beiden Systeme nennen Apps verschieden: VS Code heißt `com.microsoft.VSCode` unter macOS und `code.exe` unter Windows. Der Code auf diesen Seiten passt zu dem System, das du gerade benutzt. [system.apps](system-apps) zeigt, wie du den Namen jeder App herausfindest.",
              ],
            },
            { title: "Beides zusammenbringen", blocks: ["Geh zurück zu deinem Ding, klick auf „Auslöser hinzufügen“ und wähle „Coding“."] },
            { title: "Ausprobieren", blocks: ["Wechsle zu VS Code, und innerhalb einer Sekunde zieht die Katze das Ding an. Wechsle zu einer anderen App, und sie nimmt es ab."] },
          ],
        },
        { h2: "Mit deinem eigenen Editor", id: "with-files" },
        "Dasselbe mit Dateien. Der Ordner der App:",
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          steps: [
            { title: "Die Zeichnung speichern", blocks: ["Leg das in den Ordner `things`:", { example: "party.json", file: "things/my-party.json" }] },
            { title: "Den Auslöser speichern", blocks: ["Und das in den Ordner `triggers`:", { example: "hello.lua", file: "triggers/my-hello.lua" }] },
            {
              title: "Beides verbinden",
              blocks: [
                "Inzwischen sind beide in den Einstellungen aufgetaucht. Wähle dort für das Ding den Auslöser „Hello“ oder mach es in `config.json`: Die App hat für das Ding schon eine Zeile angelegt, es fehlt nur noch der Auslöser.",
                { code: '{ "id": "my-party", "parts": ["top"], "when": ["my-hello"] }', lang: "json", file: "config.json, in der Liste \"accessories\"" },
              ],
            },
          ],
        },
        { note: "Trägt die Katze es immer noch nicht? Vielleicht hat etwas weiter oben in der Liste den Platz eingenommen. Auf der Seite des Dings steht, was. Mehr dazu unter [Fehlersuche](troubleshooting)." },
        { h2: "Und jetzt", id: "next" },
        { cards: ["trigger", "pieces", "animation", "mcp"] },
      ],
    },
    {
      slug: "files",
      title: "Dateien und Ordner",
      lead: "Wo deine Dinge und Auslöser liegen, wie sie heißen dürfen und wann die App sie liest.",
      blocks: [
        { h2: "Der Ordner", id: "folder" },
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          code: "com.lixelv.desktop-cat/\n├── config.json          was wann getragen wird und alle Einstellungen\n├── things/\n│   ├── my-cap.json      ein Ding\n│   ├── my-cap.lua       die Auslöser nur für dieses Ding\n│   ├── scarf.json       ein geändertes Ding der App\n│   └── before/          die vorherige Version jedes Dings\n└── triggers/\n    ├── my-coding.lua    ein Auslöser\n    └── before/          die vorherige Version jedes Auslösers",
          lang: "text",
          file: "Der Ordner",
        },
        { h2: "Namen sind Ids", id: "names" },
        "Der Name einer Datei ohne Endung ist die Id des Dings oder Auslösers. Eine Id beginnt mit `my-`, danach folgen 1 bis 60 lateinische Kleinbuchstaben, Ziffern und Bindestriche. Dateien mit anderen Namen werden nicht angerührt. Zwei Ausnahmen gibt es, beide in `things`: In `my-cap.lua` stehen die [Auslöser eines Dings](private-triggers), und eine Datei wie `scarf.json` ist ein [geändertes eingebautes Ding](change-builtin).",
        "Über die Id findet ein Skript ein Ding, `cat.thing(\"my-cap\")`, und `config.json` einen Auslöser, `\"when\": [\"my-coding\"]`. In den Einstellungen steht ein anderer Name, der aus der Datei, und der darf in jeder Sprache sein.",
        { note: "Wenn du etwas in den Einstellungen anlegst, macht die App die Id aus dem Namen. Sie bleibt gleich, auch wenn du den Namen später änderst, damit Skripte das Ding nicht verlieren. Die Seite eines Auslösers oder Dings benutzt dieselbe Datei, du kannst also an beiden Stellen arbeiten." },
        { h2: "Wann eine Änderung sichtbar wird", id: "reload" },
        "Die App schaut etwa einmal pro Sekunde in die Ordner.",
        {
          list: [
            "Ein geänderter Auslöser fängt neu an: Seine Variablen sind wieder leer, und was er den Dingen gesagt hat, ist vergessen.",
            "Ein geändertes Ding wird sofort an der Katze neu gezeichnet.",
            "Ein Ding mit einem Fehler in der Datei verschwindet nicht: Die Katze trägt die letzte gute Version, und „Meine Dinge“ zeigt, was nicht stimmt.",
            "Ein Auslöser mit einem Fehler hält an und ist aus, und „Auslöser“ zeigt die Zeile.",
          ],
        },
        { h2: "Vorherige Versionen", id: "before" },
        "Bevor Claude Code eine deiner Dateien ändert und bevor du eine in den Einstellungen löschst, legt die App im Ordner `before` eine Kopie ab, eine für jede Id. „Zur vorherigen Version zurück“ und „Wiederherstellen“ in den Einstellungen holen sie zurück. Was du in deinem eigenen Editor änderst, wird dort nicht aufgehoben, also nimm git, wenn du den ganzen Verlauf willst.",
        { h2: "Wie viele und wie groß", id: "limits" },
        { rows: [["100", "Auslöser, je bis 64 KB"], ["200", "Dinge, je bis 256 KB"]] },
      ],
    },
    {
      slug: "config",
      title: "config.json",
      lead: "Alle Einstellungen in einer Datei. Das Einstellungsfenster schreibt sie, und du kannst sie auch von Hand ändern.",
      blocks: [
        {
          code: '{\n  "language": "system",\n  "color": "system",\n  "size": "normal",\n  "accessories": [\n    { "id": "headphones", "parts": ["ears", "top"], "when": ["audio-playing"], "style": "mono" },\n    { "id": "my-cap", "parts": ["top"], "when": ["my-coding", "my-weekend"] },\n    { "id": "none", "parts": ["ears", "top", "face", "paws", "neck", "fire", "desk", "side"], "when": ["always"] }\n  ]\n}',
          lang: "json",
          file: "config.json, gekürzt",
        },
        "Eine Änderung wird innerhalb einer Sekunde bemerkt. Ist in der Datei ein Fehler, überschreibt die App sie nicht: Die Katze bleibt nach der letzten guten Version angezogen, und die Einstellungen sagen, was nicht stimmt. Was du weglässt, hat den Standardwert, und ein Feld, das die App nicht kennt, ist ein Fehler.",
        { h2: "accessories", id: "accessories" },
        "Die Liste „Was wann getragen wird“, vom Wichtigsten zum Unwichtigsten. Eine Zeile daraus:",
        {
          api: [
            ["id", "string", "ein Ding: eins der [eingebauten](builtin-things) oder ein eigenes"],
            ["parts", "string[]", "die Plätze, die es braucht. Bei deinen eigenen Dingen trägt die App sie aus der Datei des Dings ein"],
            ["when", "string[]", "Auslöser: [eingebaute](builtin-triggers) oder eigene. Einer davon genügt. Eine leere Liste heißt nie"],
            ["style?", "string", "wie es aussieht, eins seiner [Aussehen](looks). Ohne Angabe das erste"],
            ["styles?", "object", "andere Aussehen für manche Auslöser: `{ \"new-year\": \"red\" }`"],
          ],
        },
        "Die Zeile `none` muss da sein, mit `always` als einzigem Auslöser. Was darunter steht, wird nicht getragen, also ist es ein guter Platz für Dinge, die du behalten, aber nicht sehen willst.",
        { note: "Ein neues Ding von dir bekommt seine Zeile von selbst, ganz oben, also geht es allen anderen vor. Auslöser hat es noch keine, du füllst nur `when` aus. Die [Auslöser eines Dings](private-triggers) stehen hier nicht: Sie wirken auch so." },
        { h2: "Die anderen Felder", id: "fields" },
        {
          api: [
            ["language", '"system" | "en" | "ru" | "de" | "es" | "fr" | "ja" | "zh" | "ko"', "der App selbst"],
            ["color", "string", "`system`, `black`, `white`, `ginger`, `calico`, `siamese`, `ragdoll` oder `chinchilla`"],
            ["size", '"small" | "normal" | "large"', "3, 4 oder 6 Punkte pro Feld"],
            ["clickThrough", "boolean", "die Maus bemerkt die Katze nicht. Standard ist `false`"],
            ["autostart", "boolean", "mit dem System starten. Standard ist `true`"],
            ["clipboard", "boolean", "die Katze hält, was du kopiert hast. Standard ist `true`"],
            ["hidden", "boolean", "niemand sonst sieht die Katze in Aufnahmen und auf geteilten Bildschirmen. Standard ist `false`"],
            ["audio.ignore", "string[]", "Ids von Apps, deren Ton keine Musik ist"],
            ["triggersOff", "string[]", "deine ausgeschalteten Auslöser"],
            ["outfits", "object[]", "gespeicherte Outfits: jeweils `name`, `color` und eine Liste `accessories`. Höchstens 12"],
            ["mcp", "boolean", "ob [Claude Code](mcp) mit deinen Dingen arbeiten darf. Standard ist `false`"],
          ],
        },
      ],
    },
  ],
}

import type { Group } from ".."

export const share: Group = {
  title: "Teilen",
  pages: [
    {
      slug: "kitty",
      title: ".kitty-Dateien",
      lead: "Eine Datei mit einem Ding und seinen Auslösern. Schick sie jemandem, und dessen Katze kann es auch tragen.",
      blocks: [
        { h2: "Speichern", id: "save" },
        "Öffne das Ding in „Meine Dinge“ und drück „Als Datei speichern“. Die Datei erscheint in Downloads. Darin sind:",
        {
          list: [
            "das Ding selbst, mit allen Aussehen und Bewegungen;",
            "die [Auslöser nur für dieses Ding](private-triggers);",
            "deine Auslöser, die dafür ausgewählt sind;",
            "deine Auslöser, die es mit [cat.thing](cat-thing) steuern, ausgewählt oder nicht.",
          ],
        },
        "Eingebaute Auslöser werden nicht kopiert, nur genannt: Die hat jeder.",
        { h2: "Öffnen", id: "open" },
        "Doppelklick auf die Datei, zieh sie auf das Einstellungsfenster oder drück „Datei öffnen“. Bevor etwas hinzugefügt wird, siehst du das Bild und den ganzen Code. Nichts läuft, bis du „Hinzufügen“ drückst.",
        { h2: "Was mit den Namen passiert", id: "names" },
        "Hast du schon ein Ding oder einen Auslöser mit derselben Id, bekommt das neue eine andere, und die Skripte in der Datei werden angepasst. Nichts von dir wird überschrieben.",
        "Die Bedingung „Immer“ kommt nicht mit der Datei, damit ein neues Ding nicht den Platz von dem einnimmt, was die Katze anhat. Die anderen Auslöser kommen mit.",
        { h2: "Grenzen", id: "limits" },
        { rows: [["2 MB", "pro Datei"], ["20", "eigene Auslöser darin"]] },
        { h2: "Ist das sicher?", id: "safe" },
        "Ein Ding ist nur eine Zeichnung. Ein Auslöser steuert nur die Katze: Zu deinen Tasten, Dateien oder ins Netzwerk führt für ihn kein Weg. Siehe [Die Sprache und ihre Grenzen](library#privacy).",
        { note: "Hängt dein Ding von einer App ab, denk an die, die das andere System haben: `com.spotify.client` unter macOS ist `spotify.exe` unter Windows. Frag nach beiden und verbinde sie mit `or`." },
      ],
    },
    {
      slug: "mcp",
      title: "Claude Code",
      lead: "LittleKitty ist auch ein MCP-Server, darum kann Claude Code ein Ding zeichnen, es sich ansehen und an deiner Katze anprobieren.",
      blocks: [
        { h2: "Verbinden", id: "connect" },
        {
          steps: [
            { title: "Erlauben", blocks: ["Öffne in den Einstellungen „Erweitert“ und schalte „Darf Dinge zeichnen und Auslöser schreiben“ ein. Standardmäßig ist es aus."] },
            { title: "Den Server hinzufügen", blocks: ["Kopier den Befehl von derselben Stelle und führ ihn im Terminal aus, unter Windows in PowerShell. Liegt die App dort, wo der Installer sie hinlegt, lautet der Befehl:", { mac: 'claude mcp add --scope user littlekitty -- "/Applications/LittleKitty.app/Contents/MacOS/LittleKitty" mcp', windows: 'claude mcp add --scope user littlekitty -- "$env:LOCALAPPDATA\\LittleKitty\\LittleKitty.exe" mcp', lang: "bash" }] },
            { title: "Um etwas bitten", blocks: ["„Zeichne meiner Katze einen Zauberhut mit funkelnden Sternen und lass sie ihn nach Mitternacht tragen.“"] },
          ],
        },
        "Die App muss laufen: Der Server reicht alles an sie weiter.",
        { h2: "Werkzeuge", id: "tools" },
        {
          rows: [
            ["guide", "das Format der Dinge und die Lua-API, die das Modell zuerst liest"],
            ["list", "deine Dinge und Auslöser, was an ihnen nicht stimmt und welche eingebauten Dinge sich ändern lassen"],
            ["read", "eine Datei"],
            ["save_thing", "prüft ein Ding und speichert es"],
            ["save_trigger", "prüft einen Auslöser, lässt ihn mit erfundenen Daten laufen und speichert ihn: für alle Dinge oder [nur für eins](private-triggers)"],
            ["preview", "ein Bild des Dings an Katzen: in jeder Haltung, jedem Aussehen, jeder Farbe, auch Bild für Bild"],
            ["try_on", "zieht es deiner Katze für 30 Sekunden an"],
            ["delete", "löscht ein Ding oder einen Auslöser oder stellt ein eingebautes Ding wieder her"],
          ],
        },
        "Durch `preview` klappt es gut: Das Modell sieht, was es gezeichnet hat, und verbessert es.",
        { h2: "Woran es herankommt", id: "reach" },
        {
          list: [
            "Nur deine eigenen Dinge und Auslöser und die [einfachen eingebauten Dinge](change-builtin), die schon offen sind. Die Einstellungen ändert es nicht.",
            "Über deine Tasten, die Zwischenablage, offene Apps oder den Zustand des Computers erfährt es nichts.",
            "Bevor es eine Datei ändert oder löscht, hebt die App die vorherige Version auf. „Wiederherstellen“ holt sie zurück.",
            "Es arbeitet über einen lokalen Socket, den nur dein Benutzer öffnen kann. Kein Port wird geöffnet, und ist der Schalter aus, gibt es auch keinen Socket.",
          ],
        },
        { h2: "Andere Programme", id: "others" },
        "Der Server spricht MCP über stdin und stdout, darum sollten auch andere Programme, die das können, ihn benutzen können. Der Befehl ist derselbe Pfad mit dem Wort `mcp` dahinter. Mit anderen Programmen hat es noch niemand ausprobiert.",
      ],
    },
  ],
}

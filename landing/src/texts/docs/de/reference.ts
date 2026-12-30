import type { Group } from ".."

export const reference: Group = {
  title: "Referenz",
  pages: [
    {
      slug: "builtin-things",
      title: "Eingebaute Dinge",
      lead: "Was die App mitbringt: die Ids für Skripte und `config.json` und die Aussehen, die jedes Ding hat.",
      blocks: [
        { h2: "Verwendung", id: "usage" },
        "Benutz die Id in [cat.thing](cat-thing) und in der Liste `accessories` der [config.json](config).",
        { code: 'cat.thing("headphones"):look("retro")\ncat.thing("santa-hat"):worn()', lang: "lua" },
        { h2: "Alle Dinge", id: "all" },
        { show: "things" },
        { h2: "Gut zu wissen", id: "notes" },
        {
          list: [
            "Ein Ding, das dein Tippen noch nicht geöffnet hat, wird nicht getragen, und ein Aussehen, das nicht offen ist, wird wie das erste gezeichnet.",
            "Alles, was mit `fire-` beginnt, ist das, was die Katze tut, wenn du schnell tippst.",
            "Sie haben keine Bewegungen für `:play()`. Die einfachen für Kopf und Hals kannst du [ändern](change-builtin), die anderen nicht.",
          ],
        },
      ],
    },
    {
      slug: "builtin-triggers",
      title: "Eingebaute Auslöser",
      lead: "Die Ereignisse der App selbst sind Skripte mit derselben API. Hier sind sie vollständig.",
      blocks: [
        "In `config.json` heißen sie nach ihrer Id, ohne `my-`. Um einen zu ändern, öffne ihn in „Auslöser“ und drück „Kopie anlegen“.",
        { h2: "Alle Auslöser", id: "all" },
        { show: "triggers" },
        { h2: "Gut zu wissen", id: "notes" },
        {
          list: [
            "Der längste, `offline`, ist auch ein gutes Beispiel dafür, wie man ein Ding steuert: Er lässt das WLAN-Schild ausgehen und wieder aufleuchten.",
            "Unter Windows sind `airpods-connected`, `focus` und `screenshot` nie an.",
            "Sind mehrere Auslöser mit eigenem Aussehen an, zählt der mit weniger Tagen im Jahr.",
          ],
        },
      ],
    },
    {
      slug: "limits",
      title: "Grenzen",
      lead: "Alle Zahlen an einem Ort.",
      blocks: [
        { h2: "Skripte", id: "scripts" },
        {
          rows: [
            ["100", "eigene Auslöser"],
            ["20", "Auslöser in der Datei eines Dings"],
            ["64 KB", "pro Datei"],
            ["1–60", "Zeichen im Namen eines Auslösers"],
            ["50 ms", "pro Aufruf"],
            ["4 MB", "Speicher"],
            ["32", "Zuhörer mit [on](on)"],
            ["32", "wartende Funktionen in [after](after)"],
            ["64", "Befehle an Dinge auf einmal"],
            ["20 × 200", "Zeilen und Zeichen, die von [print](print) bleiben"],
          ],
        },
        { h2: "Dinge", id: "things" },
        {
          rows: [
            ["200", "eigene Dinge"],
            ["256 KB", "pro Datei"],
            ["1–40", "Zeichen im Namen eines Dings oder Aussehens"],
            ["24", "Farben"],
            ["1–12", "Aussehen"],
            ["24", "Bewegungen"],
            ["12", "Teile in einem Aussehen oder einer Bewegung"],
            ["1–24", "Bilder in einem Teil"],
            ["22 × 31", "Felder in einer Zeichnung"],
            ["40", "Felder von der Ecke, für `x` und `y`"],
          ],
        },
        { h2: "Alles andere", id: "else" },
        {
          rows: [
            ["1–60", "Zeichen in einer Id nach `my-`"],
            ["2 MB, 20", "die Größe einer [.kitty-Datei](kitty) und die Auslöser darin"],
            ["12", "gespeicherte Outfits"],
            ["1 s", "wie oft Dateien gelesen und Auslöser gefragt werden"],
          ],
        },
      ],
    },
    {
      slug: "troubleshooting",
      title: "Fehlersuche",
      lead: "Wo du nachsehen kannst, wenn die Katze nicht tut, was du willst.",
      blocks: [
        { h2: "Die Katze trägt das Ding nicht", id: "not-worn" },
        {
          steps: [
            { title: "Ist der Auslöser an?", blocks: ["Öffne ihn in „Auslöser“: Auf der Seite steht, ob er gerade an ist. Gibt es einen Fehler, steht er auch dort."] },
            { title: "Ist er für das Ding ausgewählt?", blocks: ["Ein Auslöser allein zieht nichts an. Öffne das Ding und sieh dir seine Auslöser an. Die [nur für dieses Ding](private-triggers) musst du nicht wählen."] },
            { title: "Ist der Platz frei?", blocks: ["Vielleicht hat etwas weiter oben in der Liste dieselbe Stelle der Katze eingenommen. Auf der Seite des Dings steht, was. Schieb dein Ding in „Was wann getragen wird“ nach oben."] },
            { title: "Steht es über „Nichts“?", blocks: ["Was unter dieser Zeile steht, wird nie getragen."] },
          ],
        },
        "„Anprobieren“ hilft, beides zu trennen: Sieht man das Ding dann, ist die Zeichnung in Ordnung, und es liegt am Auslöser oder an der Reihenfolge.",
        { h2: "Die Datei taucht nicht auf", id: "no-file" },
        {
          list: [
            "Ihr Name beginnt mit `my-`, und danach kommen nur lateinische Kleinbuchstaben, Ziffern und Bindestriche.",
            "Sie endet auf `.lua` und liegt im Ordner `triggers`, oder sie endet auf `.json` und liegt in `things`.",
            "Dein Editor hat kein `.txt` angehängt.",
          ],
        },
        { h2: "Ein Auslöser geht nie an", id: "never-on" },
        "Gib aus, was er sieht, und schau unter seinen Code:",
        { example: "log.lua", file: "my-log.lua" },
        {
          list: [
            "Die Id der App ist genau so geschrieben, wie `system.apps.front` sie ausgibt, mit denselben Groß- und Kleinbuchstaben.",
            "`system` wird innerhalb der Funktion gelesen, nicht oben in der Datei. Siehe [Wie Auslöser funktionieren](triggers#fresh).",
            "Das Feld ist auf deinem System bekannt: [Manche](system-more#macos) gibt es nur unter macOS.",
          ],
        },
        { h2: "Fehler in Skripten", id: "script-errors" },
        "Sie stehen auf der Seite des Auslösers, mit der Zeile. Das Skript steht still, bis du die Datei änderst oder es aus- und wieder einschaltest.",
        {
          rows: [
            ["Die Datei ruft trigger(Name, Funktion) nicht auf.", "jede Datei braucht [trigger](trigger)"],
            ["trigger darf in einer Datei nur einmal aufgerufen werden", "leg für jedes Ereignis eine Datei an, oder sammle sie in der [Datei eines Dings](private-triggers)"],
            ["trigger darf nur aufgerufen werden, während die Datei gelesen wird, nicht später", "ruf es direkt in der Datei auf, nicht in `after` oder `on`"],
            ["die Auslöser von „my-mug“ steuern nur „my-mug“ selbst", "für andere Dinge leg einen Auslöser auf der Seite „Auslöser“ an"],
            ["die Funktion des Auslösers muss true oder false zurückgeben, sie gab aber … zurück", "vergleich mit etwas, damit ein `true` oder `false` herauskommt"],
            ["es gibt kein Ereignis „…“", "ein Vertipper im Namen. Die [Liste der Ereignisse](on#events) ist kurz"],
            ["das Skript braucht zu lange, es hat jeweils 50 ms", "eine Schleife hört nicht auf"],
            ["Dem Skript ist der Speicher ausgegangen: Mehr als 4 MB gibt es nicht.", "eine Tabelle oder ein Text wächst immer weiter"],
            ["attempt to index a nil value (field 'battery')", "dieser Computer hat keinen Akku: prüf zuerst auf `nil`"],
            ["attempt to call a nil value", "so eine Funktion gibt es hier nicht. Siehe [was es gibt](library#there)"],
          ],
        },
        { h2: "Fehler in Dingen", id: "thing-errors" },
        "Sie stehen in „Meine Dinge“. Solange es einen gibt, trägt die Katze die letzte gute Version.",
        {
          rows: [
            ["Zeile 2, Feld 5: Die Farbe „q“ gibt es in colors nicht", "ein Buchstabe in der Zeichnung hat keine Farbe. Für ein leeres Feld schreib einen Punkt"],
            ["„p“: „#fff“ ist keine Farbe, es muss wie #ff990a aussehen", "alle sechs Ziffern sind nötig"],
            ["from und to gehen nur zusammen", "ein [Übergang](animation#transitions) braucht beide Aussehen"],
            ["colors: Der Tastatur fehlt die Farbe „P“, sie braucht o (Umriss), …", "eine [Tastatur](keyboards) braucht alle vier Farben"],
            ["Format 2 kennt diese Version nicht, es muss 1 sein", "das Ding wurde für eine neuere Version der App gemacht"],
          ],
        },
        { h2: "Das Skript sagt, dass es das Ding nicht gibt", id: "notes" },
        "Zeilen wie „es gibt kein Ding „my-lmap““ unter dem Code sind keine Fehler: Das Skript läuft weiter. Vergleich die Id mit dem Namen der Datei.",
        { h2: "Etwas anderes", id: "else" },
        "Leg auf [GitHub](https://github.com/lixelv/little-kitty/issues) ein Issue an. Füg die Datei bei und das, was die App sagt.",
      ],
    },
  ],
}

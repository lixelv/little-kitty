use std::fmt::Display;

use super::en::Comments;

// The menu and the windows.
pub const SETTINGS: &str = "Einstellungen…";
pub const SETTINGS_TITLE: &str = "Einstellungen der Katze";
pub const CLICK_THROUGH: &str = "Klicks durchlassen";
pub const OUTFITS: &str = "Outfit";
pub const LANGUAGE: &str = "Sprache";
pub const LANGUAGES: [&str; 8] = ["Englisch", "Russisch", "Deutsch", "Spanisch", "Französisch", "Japanisch", "Chinesisch", "Koreanisch"];
pub const QUIT: &str = "Beenden";
pub fn update_to(version: &str) -> String {
    format!("Auf {version} aktualisieren")
}
pub const PICTURE: &str = "Bild.png";
pub const WHEN_PAGE: &str = "Einstellungen → „Was wann getragen wird“";

// The updater.
pub fn not_github(address: &str) -> String {
    format!("Die Antwort kommt nicht von GitHub: {address}")
}
pub fn not_downloaded(error: &str) -> String {
    format!("Herunterladen hat nicht geklappt: {error}")
}
pub const NOT_AN_APP: &str = "Die Katze wurde nicht aus einer App gestartet";
pub const AD_HOC: &str = "Diese Version hat eine vorläufige Signatur, darum lässt sich die neue mit nichts vergleichen";
pub fn not_written(error: &str) -> String {
    format!("Neben die App ließ sich nichts schreiben: {error}")
}
pub fn wrong_signature(error: &str) -> String {
    format!("Die neue Version hat eine andere Signatur: {error}")
}
pub fn wrong_version(inside: &str, version: &str) -> String {
    format!("In der Datei steckt Version {inside}, nicht {version}")
}

// Files.
pub fn not_a_kitty(ending: &str) -> String {
    format!("Das ist keine .{ending}-Datei.")
}
pub const NO_SUCH_THING: &str = "So ein Ding gibt es nicht.";
pub fn too_long(kilobytes: u64) -> String {
    format!("Die Datei ist größer als {kilobytes} KB.")
}
pub fn too_many_files(most: usize) -> String {
    format!("Es können höchstens {most} sein: Lösche zuerst etwas.")
}
pub const NOT_KEPT: &str = "Die vorherige Version ließ sich nicht aufheben.";
pub const NO_SUCH_FILE: &str = "So eine Datei gibt es nicht.";
pub const NOT_UTF8: &str = "Das ist kein UTF-8-Text.";
pub fn too_many_own_triggers(most: usize) -> String {
    format!("Dieses Ding hat mehr als {most} eigene Auslöser: Sie passen nicht in eine Datei.")
}
pub fn kitty_too_long(megabytes: usize) -> String {
    format!("Die Datei ist größer als {megabytes} MB.")
}
pub fn kitty_broken(error: impl Display) -> String {
    format!("Das ist keine kitty-Datei: {error}")
}
pub const KITTY_TOO_NEW: &str = "Die Datei wurde mit einer neueren Version von LittleKitty gemacht.";
pub const KITTY_TRIGGERS_TOO_LONG: &str = "Die Auslöser in der Datei sind zu groß.";

// config.json.
pub fn too_many_outfits(most: usize) -> String {
    format!("es sind mehr als {most} Outfits")
}
pub fn bad_outfit_name(name: &str, longest: usize) -> String {
    format!("der Outfit-Name „{name}“ passt nicht: Er braucht 1 bis {longest} Zeichen und keine Leerzeichen am Rand")
}
pub fn outfit_twice(name: &str) -> String {
    format!("das Outfit „{name}“ gibt es zweimal")
}
pub fn in_outfit(name: &str, error: &str) -> String {
    format!("im Outfit „{name}“: {error}")
}
pub fn rule_twice(id: impl Display) -> String {
    format!("„{id}“ steht zweimal in der Liste")
}
pub fn rule_without_look(id: impl Display, look: impl Display) -> String {
    format!("„{id}“ hat kein Aussehen „{look}“")
}
pub fn look_for_always(id: impl Display) -> String {
    format!("das Aussehen von „{id}“ für „always“ gehört in „style“")
}
pub const NONE_IS_ALWAYS: &str = "„none“ kann nur die Bedingung „always“ haben";
pub const NO_NONE: &str = "in der Liste fehlt „none“";

// Ids.
pub fn bad_id(id: &str, own: &str, longest: usize) -> String {
    format!("„{id}“ passt nicht: Es muss „{own}“ sein und dann bis zu {longest} lateinische Kleinbuchstaben, Ziffern und Bindestriche")
}
pub fn not_changeable(id: &str) -> String {
    format!("„{id}“ lässt sich nicht ändern: Von den Dingen der App gehen nur die einfachen für Kopf und Hals")
}
pub fn bad_look(look: &str) -> String {
    format!("ein Aussehen „{look}“ kann es nicht geben")
}

// Things of one's own.
pub fn bad_format(format: impl Display, needed: impl Display) -> String {
    format!("Format {format} kennt diese Version nicht, es muss {needed} sein")
}
pub const BAD_PARTS: &str = "parts: Mindestens ein Körperteil ist nötig, und jeder nur einmal";
pub const NO_OWN_FIRE: &str = "parts: Eigenes Feuer gibt es nicht";
pub fn too_many_colors(most: usize) -> String {
    format!("colors: mehr als {most} Farben")
}
pub fn desk_without_color(letter: char) -> String {
    format!("colors: Der Tastatur fehlt die Farbe „{letter}“, sie braucht o (Umriss), k (zwischen den Tasten), K (Tasten) und P (gedrückte Taste)")
}
pub fn looks_count(most: usize) -> String {
    format!("looks: 1 bis {most} Aussehen sind nötig")
}
pub fn look_locked(id: impl Display) -> String {
    format!("das Aussehen „{id}“ ist noch gesperrt")
}
pub fn thing_locked(id: impl Display) -> String {
    format!("„{id}“ ist noch gesperrt: Ändern geht erst, wenn es offen ist")
}
pub fn too_many_moves(most: usize) -> String {
    format!("moves: mehr als {most} Bewegungen")
}
pub fn in_look(id: impl Display, error: &str) -> String {
    format!("Aussehen „{id}“: {error}")
}
pub const LOOK_TWICE: &str = "gibt es zweimal";
pub fn unknown_color(letter: char) -> String {
    format!("das Ding selbst hat keine Farbe „{letter}“ in colors")
}
pub fn in_move(id: impl Display, error: &str) -> String {
    format!("Bewegung „{id}“: {error}")
}
pub const MOVE_TWICE: &str = "gibt es zweimal";
pub const FROM_WITH_TO: &str = "from und to gehen nur zusammen";
pub const FROM_IS_TO: &str = "from und to sind dasselbe Aussehen";
pub fn no_look(look: impl Display) -> String {
    format!("es gibt kein Aussehen „{look}“")
}
pub fn too_many_pieces(most: usize) -> String {
    format!("mehr als {most} Teile")
}
pub fn in_piece(number: usize, error: &str) -> String {
    format!("Teil {number}, {error}")
}
pub fn too_far(most: impl Display) -> String {
    format!("x und y: höchstens {most} Felder weit")
}
pub fn frames_count(most: usize) -> String {
    format!("frames: 1 bis {most} Bilder sind nötig")
}
pub fn in_frame(number: usize, error: &str) -> String {
    format!("Bild {number}, {error}")
}
pub fn too_many_rows(most: usize) -> String {
    format!("mehr als {most} Zeilen")
}
pub fn row_too_long(row: usize, most: usize) -> String {
    format!("Zeile {row}: länger als {most} Felder")
}
pub fn cell_without_color(row: usize, cell: usize, letter: char) -> String {
    format!("Zeile {row}, Feld {cell}: Die Farbe „{letter}“ gibt es in colors nicht")
}
pub fn bad_name(longest: usize) -> String {
    format!("name: 1 bis {longest} Zeichen sind nötig, ohne Leerzeichen am Rand")
}
pub fn bad_letter(letter: char) -> String {
    format!("„{letter}“ passt nicht: Eine Farbe heißt nach einem lateinischen Buchstaben oder einer Ziffer")
}
pub fn not_a_color(letter: char, color: &str) -> String {
    format!("„{letter}“: „{color}“ ist keine Farbe, es muss wie #ff990a aussehen")
}

// Triggers.
pub fn no_thing(id: &str) -> String {
    format!("es gibt kein Ding „{id}“")
}
pub fn only_own_thing(id: impl Display) -> String {
    format!("die Auslöser von „{id}“ steuern nur „{id}“ selbst")
}
pub fn thing_without_look(id: &str, look: &str) -> String {
    format!("das Ding „{id}“ hat kein Aussehen „{look}“")
}
pub fn thing_does_not_fill(id: &str) -> String {
    format!("das Ding „{id}“ lässt sich nicht füllen")
}
pub fn thing_without_move(id: &str, play: &str) -> String {
    format!("das Ding „{id}“ hat keine Bewegung „{play}“")
}
pub const SCRIPT_BROKE: &str = "Das Skript ist kaputtgegangen.";
pub const OUT_OF_MEMORY: &str = "Dem Skript ist der Speicher ausgegangen: Mehr als 4 MB gibt es nicht.";
pub fn at_line(line: &str, what: &str) -> String {
    format!("Zeile {line}: {what}")
}
pub const SCRIPT_TOO_LONG: &str = "Die Datei ist größer als 64 KB.";
pub const NO_TRIGGER: &str = "Die Datei ruft trigger(Name, Funktion) nicht auf.";
pub fn not_a_boolean(what: &str) -> String {
    format!("die Funktion des Auslösers muss true oder false zurückgeben, sie gab aber {what} zurück")
}
pub const STRING_TOO_LONG: &str = "der Text würde zu lang";
pub const TOO_SLOW: &str = "das Skript braucht zu lange, es hat jeweils 50 ms";
pub const TRIGGER_TWICE: &str = "trigger darf in einer Datei nur einmal aufgerufen werden";
pub const TRIGGER_LATE: &str = "trigger darf nur aufgerufen werden, während die Datei gelesen wird, nicht später";
pub fn too_many_triggers(most: usize) -> String {
    format!("ein Ding kann höchstens {most} eigene Auslöser haben")
}
pub fn trigger_name(longest: usize) -> String {
    format!("der Name des Auslösers braucht 1 bis {longest} Zeichen")
}
pub fn no_event(event: &str, all: &str) -> String {
    format!("es gibt kein Ereignis „{event}“, es gibt {all}")
}
pub fn too_many_on(most: usize) -> String {
    format!("on darf höchstens {most}-mal aufgerufen werden")
}
pub const AFTER_SECONDS: &str = "after braucht eine Zahl von Sekunden, nicht kleiner als null";
pub fn too_many_after(most: usize) -> String {
    format!("after wartet schon {most}-mal, mehr geht nicht")
}
pub fn too_many_orders(most: usize) -> String {
    format!("auf einmal gehen höchstens {most} Befehle an Dinge")
}
pub const FILL_SHARE: &str = "fill braucht eine Zahl von 0 bis 1";

// The forms for triggers.
pub fn switch_name(most: usize) -> String {
    format!("Ein Name für „Kurzbefehle“ hat 1 bis {most} Zeichen.")
}
pub const PICK_AN_APP: &str = "Wähle eine App.";
pub const PICK_A_DAY: &str = "Wähle mindestens einen Tag.";
pub const NO_SUCH_TIME: &str = "So eine Uhrzeit gibt es nicht.";
pub const NO_SUCH_DATE: &str = "So ein Datum gibt es nicht.";
pub const BATTERY_RANGE: &str = "Ein Akku hat 0 bis 100 %, und die erste Zahl ist die kleinere.";
pub const ENDS_BEFORE: &str = "Es endet, bevor es anfängt.";

pub const FORM: Comments = Comments {
    above: "Mit einem Formular gemacht. Wenn du es von Hand änderst, öffnet das Formular diese Datei nicht mehr.",
    monday: "Ab Montag.",
    midnight: "Nach Mitternacht: Es zählt der Tag, an dem es angefangen hat.",
    dates: "Monat und Tag: 1231 ist der 31. Dezember.",
    moments: "Monat, Tag, Stunden und Minuten, und davor das Jahr, falls es eines gibt: 12311830 ist der 31. Dezember, 18:30.",
};

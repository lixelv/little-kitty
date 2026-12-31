use std::fmt::Display;

use super::en::Comments;

// The menu and the windows.
pub const SETTINGS: &str = "Ajustes…";
pub const SETTINGS_TITLE: &str = "Ajustes del gato";
pub const CLICK_THROUGH: &str = "Dejar pasar los clics";
pub const OUTFITS: &str = "Conjunto";
pub const LANGUAGE: &str = "Idioma";
pub const LANGUAGES: [&str; 8] = ["Inglés", "Ruso", "Alemán", "Español", "Francés", "Japonés", "Chino", "Coreano"];
pub const QUIT: &str = "Salir";
pub fn update_to(version: &str) -> String {
    format!("Actualizar a {version}")
}
pub const PICTURE: &str = "Imagen.png";
pub const WHEN_PAGE: &str = "Ajustes → «Qué ponerse y cuándo»";

// The updater.
pub fn not_github(address: &str) -> String {
    format!("La respuesta no viene de GitHub: {address}")
}
pub fn not_downloaded(error: &str) -> String {
    format!("No se ha podido descargar: {error}")
}
pub const NOT_AN_APP: &str = "El gato no se ha iniciado desde una app";
pub const AD_HOC: &str = "Esta versión tiene una firma temporal, así que no hay con qué comparar la nueva";
pub fn not_written(error: &str) -> String {
    format!("No se ha podido escribir junto a la app: {error}")
}
pub fn wrong_signature(error: &str) -> String {
    format!("La nueva versión tiene otra firma: {error}")
}
pub fn wrong_version(inside: &str, version: &str) -> String {
    format!("El archivo contiene la versión {inside}, no la {version}")
}

// Files.
pub fn not_a_kitty(ending: &str) -> String {
    format!("Esto no es un archivo .{ending}.")
}
pub const NO_SUCH_THING: &str = "No existe ese objeto.";
pub fn too_long(kilobytes: u64) -> String {
    format!("El archivo ocupa más de {kilobytes} KB.")
}
pub fn too_many_files(most: usize) -> String {
    format!("No puede haber más de {most}: elimina algo primero.")
}
pub const NOT_KEPT: &str = "No se ha podido guardar la versión anterior.";
pub const NO_SUCH_FILE: &str = "No existe ese archivo.";
pub const NOT_UTF8: &str = "Esto no es texto UTF-8.";
pub fn too_many_own_triggers(most: usize) -> String {
    format!("Este objeto tiene más de {most} activadores propios: no caben en un archivo.")
}
pub fn kitty_too_long(megabytes: usize) -> String {
    format!("El archivo ocupa más de {megabytes} MB.")
}
pub fn kitty_broken(error: impl Display) -> String {
    format!("Esto no es un archivo kitty: {error}")
}
pub const KITTY_TOO_NEW: &str = "El archivo se hizo con una versión más nueva de LittleKitty.";
pub const KITTY_TRIGGERS_TOO_LONG: &str = "Los activadores del archivo son demasiado grandes.";

// config.json.
pub fn too_many_outfits(most: usize) -> String {
    format!("hay más de {most} conjuntos")
}
pub fn bad_outfit_name(name: &str, longest: usize) -> String {
    format!("el nombre del conjunto «{name}» no sirve: necesita de 1 a {longest} caracteres, sin espacios en los extremos")
}
pub fn outfit_twice(name: &str) -> String {
    format!("el conjunto «{name}» está dos veces")
}
pub fn in_outfit(name: &str, error: &str) -> String {
    format!("en el conjunto «{name}»: {error}")
}
pub fn rule_twice(id: impl Display) -> String {
    format!("«{id}» está dos veces en la lista")
}
pub fn rule_without_look(id: impl Display, look: impl Display) -> String {
    format!("«{id}» no tiene el aspecto «{look}»")
}
pub fn look_for_always(id: impl Display) -> String {
    format!("el aspecto de «{id}» para «always» va en «style»")
}
pub const NONE_IS_ALWAYS: &str = "«none» solo puede tener la condición «always»";
pub const NO_NONE: &str = "falta «none» en la lista";

// Ids.
pub fn bad_id(id: &str, own: &str, longest: usize) -> String {
    format!("«{id}» no sirve: debe ser «{own}» y luego hasta {longest} letras latinas minúsculas, cifras y guiones")
}
pub fn not_changeable(id: &str) -> String {
    format!("«{id}» no se puede cambiar: de los objetos de la app solo cambian los sencillos, de la cabeza y del cuello")
}
pub fn bad_look(look: &str) -> String {
    format!("no puede haber un aspecto «{look}»")
}

// Things of one's own.
pub fn bad_format(format: impl Display, needed: impl Display) -> String {
    format!("esta versión no conoce el formato {format}, debe ser {needed}")
}
pub const BAD_PARTS: &str = "parts: hace falta al menos una parte del cuerpo, y cada una solo una vez";
pub const NO_OWN_FIRE: &str = "parts: no se puede hacer un fuego propio";
pub fn too_many_colors(most: usize) -> String {
    format!("colors: más de {most} colores")
}
pub fn desk_without_color(letter: char) -> String {
    format!("colors: al teclado le falta el color «{letter}», necesita o (contorno), k (entre las teclas), K (teclas) y P (tecla pulsada)")
}
pub fn looks_count(most: usize) -> String {
    format!("looks: hacen falta de 1 a {most} aspectos")
}
pub fn look_locked(id: impl Display) -> String {
    format!("el aspecto «{id}» sigue bloqueado")
}
pub fn thing_locked(id: impl Display) -> String {
    format!("«{id}» sigue bloqueado: se podrá cambiar cuando se abra")
}
pub fn too_many_moves(most: usize) -> String {
    format!("moves: más de {most} movimientos")
}
pub fn in_look(id: impl Display, error: &str) -> String {
    format!("aspecto «{id}»: {error}")
}
pub const LOOK_TWICE: &str = "está dos veces";
pub fn unknown_color(letter: char) -> String {
    format!("el objeto no tiene el color «{letter}» en colors")
}
pub fn in_move(id: impl Display, error: &str) -> String {
    format!("movimiento «{id}»: {error}")
}
pub const MOVE_TWICE: &str = "está dos veces";
pub const FROM_WITH_TO: &str = "from y to solo van juntos";
pub const FROM_IS_TO: &str = "from y to son el mismo aspecto";
pub fn no_look(look: impl Display) -> String {
    format!("no existe el aspecto «{look}»")
}
pub fn too_many_pieces(most: usize) -> String {
    format!("más de {most} piezas")
}
pub fn in_piece(number: usize, error: &str) -> String {
    format!("pieza {number}, {error}")
}
pub fn too_far(most: impl Display) -> String {
    format!("x e y: no más lejos de {most} casillas")
}
pub fn frames_count(most: usize) -> String {
    format!("frames: hacen falta de 1 a {most} fotogramas")
}
pub fn in_frame(number: usize, error: &str) -> String {
    format!("fotograma {number}, {error}")
}
pub fn too_many_rows(most: usize) -> String {
    format!("más de {most} filas")
}
pub fn row_too_long(row: usize, most: usize) -> String {
    format!("fila {row}: más larga de {most} casillas")
}
pub fn cell_without_color(row: usize, cell: usize, letter: char) -> String {
    format!("fila {row}, casilla {cell}: el color «{letter}» no está en colors")
}
pub fn bad_name(longest: usize) -> String {
    format!("name: hacen falta de 1 a {longest} caracteres, sin espacios en los extremos")
}
pub fn bad_letter(letter: char) -> String {
    format!("«{letter}» no sirve: un color se llama con una letra latina o una cifra")
}
pub fn not_a_color(letter: char, color: &str) -> String {
    format!("«{letter}»: «{color}» no es un color, debe ser como #ff990a")
}

// Triggers.
pub fn no_thing(id: &str) -> String {
    format!("no existe el objeto «{id}»")
}
pub fn only_own_thing(id: impl Display) -> String {
    format!("los activadores de «{id}» solo controlan «{id}»")
}
pub fn thing_without_look(id: &str, look: &str) -> String {
    format!("el objeto «{id}» no tiene el aspecto «{look}»")
}
pub fn thing_does_not_fill(id: &str) -> String {
    format!("el objeto «{id}» no se puede llenar")
}
pub fn thing_without_move(id: &str, play: &str) -> String {
    format!("el objeto «{id}» no tiene el movimiento «{play}»")
}
pub const SCRIPT_BROKE: &str = "El script ha fallado.";
pub const OUT_OF_MEMORY: &str = "El script se ha quedado sin memoria: 4 MB es el máximo.";
pub fn at_line(line: &str, what: &str) -> String {
    format!("Línea {line}: {what}")
}
pub const SCRIPT_TOO_LONG: &str = "El archivo ocupa más de 64 KB.";
pub const NO_TRIGGER: &str = "El archivo no llama a trigger(nombre, función).";
pub fn not_a_boolean(what: &str) -> String {
    format!("la función del activador debe devolver true o false, pero ha devuelto {what}")
}
pub const STRING_TOO_LONG: &str = "el texto sería demasiado largo";
pub const TOO_SLOW: &str = "el script tarda demasiado, tiene 50 ms cada vez";
pub const TRIGGER_TWICE: &str = "trigger solo se puede llamar una vez por archivo";
pub const TRIGGER_LATE: &str = "trigger solo se puede llamar mientras se lee el archivo, no después";
pub fn too_many_triggers(most: usize) -> String {
    format!("un objeto puede tener como mucho {most} activadores propios")
}
pub fn trigger_name(longest: usize) -> String {
    format!("el nombre del activador debe tener de 1 a {longest} caracteres")
}
pub fn no_event(event: &str, all: &str) -> String {
    format!("no existe el evento «{event}», existen {all}")
}
pub fn too_many_on(most: usize) -> String {
    format!("on se puede llamar como mucho {most} veces")
}
pub const AFTER_SECONDS: &str = "after necesita un número de segundos, no menor que cero";
pub fn too_many_after(most: usize) -> String {
    format!("after ya espera {most} veces, y ese es el máximo")
}
pub fn too_many_orders(most: usize) -> String {
    format!("se pueden dar como mucho {most} órdenes a los objetos a la vez")
}
pub const FILL_SHARE: &str = "fill necesita un número de 0 a 1";

// The forms for triggers.
pub fn switch_name(most: usize) -> String {
    format!("Un nombre para Atajos tiene de 1 a {most} caracteres.")
}
pub const PICK_AN_APP: &str = "Elige una app.";
pub const PICK_A_DAY: &str = "Elige al menos un día.";
pub const NO_SUCH_TIME: &str = "No existe esa hora.";
pub const NO_SUCH_DATE: &str = "No existe esa fecha.";
pub const BATTERY_RANGE: &str = "La batería puede estar entre el 0 y el 100 %, y el primer número es el menor.";
pub const ENDS_BEFORE: &str = "Termina antes de empezar.";

pub const FORM: Comments = Comments {
    above: "Hecho con un formulario. Si lo cambias a mano, el formulario ya no abrirá este archivo.",
    monday: "Desde el lunes.",
    midnight: "Pasada la medianoche: el día es el del comienzo.",
    dates: "Mes y día: 1231 es el 31 de diciembre.",
    moments: "Mes, día, horas y minutos, y antes el año, si lo hay: 12311830 es el 31 de diciembre a las 18:30.",
};

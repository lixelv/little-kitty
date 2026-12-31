use std::fmt::Display;

use super::en::Comments;

// The menu and the windows.
pub const SETTINGS: &str = "Réglages…";
pub const SETTINGS_TITLE: &str = "Réglages du chat";
pub const CLICK_THROUGH: &str = "Laisser passer les clics";
pub const OUTFITS: &str = "Tenue";
pub const LANGUAGE: &str = "Langue";
pub const LANGUAGES: [&str; 8] = ["Anglais", "Russe", "Allemand", "Espagnol", "Français", "Japonais", "Chinois", "Coréen"];
pub const QUIT: &str = "Quitter";
pub fn update_to(version: &str) -> String {
    format!("Passer à la version {version}")
}
pub const PICTURE: &str = "Image.png";
pub const WHEN_PAGE: &str = "Réglages → « Quoi porter et quand »";

// The updater.
pub fn not_github(address: &str) -> String {
    format!("La réponse ne vient pas de GitHub : {address}")
}
pub fn not_downloaded(error: &str) -> String {
    format!("Le téléchargement a échoué : {error}")
}
pub const NOT_AN_APP: &str = "Le chat n’a pas été lancé depuis une app";
pub const AD_HOC: &str = "Cette version a une signature provisoire, il n’y a donc rien à quoi comparer la nouvelle";
pub fn not_written(error: &str) -> String {
    format!("Impossible d’écrire à côté de l’app : {error}")
}
pub fn wrong_signature(error: &str) -> String {
    format!("La nouvelle version a une autre signature : {error}")
}
pub fn wrong_version(inside: &str, version: &str) -> String {
    format!("Le fichier contient la version {inside}, pas la {version}")
}

// Files.
pub fn not_a_kitty(ending: &str) -> String {
    format!("Ce n’est pas un fichier .{ending}.")
}
pub const NO_SUCH_THING: &str = "Cet objet n’existe pas.";
pub fn too_long(kilobytes: u64) -> String {
    format!("Le fichier dépasse {kilobytes} Ko.")
}
pub fn too_many_files(most: usize) -> String {
    format!("Il ne peut pas y en avoir plus de {most} : supprime d’abord quelque chose.")
}
pub const NOT_KEPT: &str = "Impossible de garder la version précédente.";
pub const NO_SUCH_FILE: &str = "Ce fichier n’existe pas.";
pub const NOT_UTF8: &str = "Ce n’est pas du texte UTF-8.";
pub fn too_many_own_triggers(most: usize) -> String {
    format!("Cet objet a plus de {most} déclencheurs à toi : ils ne tiennent pas dans un fichier.")
}
pub fn kitty_too_long(megabytes: usize) -> String {
    format!("Le fichier dépasse {megabytes} Mo.")
}
pub fn kitty_broken(error: impl Display) -> String {
    format!("Ce n’est pas un fichier kitty : {error}")
}
pub const KITTY_TOO_NEW: &str = "Le fichier vient d’une version plus récente de LittleKitty.";
pub const KITTY_TRIGGERS_TOO_LONG: &str = "Les déclencheurs du fichier sont trop gros.";

// config.json.
pub fn too_many_outfits(most: usize) -> String {
    format!("il y a plus de {most} tenues")
}
pub fn bad_outfit_name(name: &str, longest: usize) -> String {
    format!("le nom de tenue « {name} » ne convient pas : il faut 1 à {longest} caractères, sans espaces aux extrémités")
}
pub fn outfit_twice(name: &str) -> String {
    format!("la tenue « {name} » est là deux fois")
}
pub fn in_outfit(name: &str, error: &str) -> String {
    format!("dans la tenue « {name} » : {error}")
}
pub fn rule_twice(id: impl Display) -> String {
    format!("« {id} » est deux fois dans la liste")
}
pub fn rule_without_look(id: impl Display, look: impl Display) -> String {
    format!("« {id} » n’a pas l’apparence « {look} »")
}
pub fn look_for_always(id: impl Display) -> String {
    format!("l’apparence de « {id} » pour « always » se met dans « style »")
}
pub const NONE_IS_ALWAYS: &str = "« none » ne peut avoir que la condition « always »";
pub const NO_NONE: &str = "il manque « none » dans la liste";

// Ids.
pub fn bad_id(id: &str, own: &str, longest: usize) -> String {
    format!("« {id} » ne convient pas : il faut « {own} », puis jusqu’à {longest} minuscules latines, chiffres et traits d’union")
}
pub fn not_changeable(id: &str) -> String {
    format!("« {id} » ne peut pas être modifié : parmi les objets de l’app, seuls les plus simples, pour la tête et le cou, le peuvent")
}
pub fn bad_look(look: &str) -> String {
    format!("il ne peut pas y avoir d’apparence « {look} »")
}

// Things of one's own.
pub fn bad_format(format: impl Display, needed: impl Display) -> String {
    format!("cette version ne connaît pas le format {format}, il faut {needed}")
}
pub const BAD_PARTS: &str = "parts : il faut au moins une partie du corps, chacune une seule fois";
pub const NO_OWN_FIRE: &str = "parts : on ne peut pas créer son propre feu";
pub fn too_many_colors(most: usize) -> String {
    format!("colors : plus de {most} couleurs")
}
pub fn desk_without_color(letter: char) -> String {
    format!("colors : il manque au clavier la couleur « {letter} », il lui faut o (contour), k (entre les touches), K (touches) et P (touche enfoncée)")
}
pub fn looks_count(most: usize) -> String {
    format!("looks : il faut 1 à {most} apparences")
}
pub fn look_locked(id: impl Display) -> String {
    format!("l’apparence « {id} » est encore verrouillée")
}
pub fn thing_locked(id: impl Display) -> String {
    format!("« {id} » est encore verrouillé : tu pourras le modifier quand il sera ouvert")
}
pub fn too_many_moves(most: usize) -> String {
    format!("moves : plus de {most} mouvements")
}
pub fn in_look(id: impl Display, error: &str) -> String {
    format!("apparence « {id} » : {error}")
}
pub const LOOK_TWICE: &str = "est là deux fois";
pub fn unknown_color(letter: char) -> String {
    format!("l’objet lui-même n’a pas de couleur « {letter} » dans colors")
}
pub fn in_move(id: impl Display, error: &str) -> String {
    format!("mouvement « {id} » : {error}")
}
pub const MOVE_TWICE: &str = "est là deux fois";
pub const FROM_WITH_TO: &str = "from et to ne vont qu’ensemble";
pub const FROM_IS_TO: &str = "from et to sont la même apparence";
pub fn no_look(look: impl Display) -> String {
    format!("il n’y a pas d’apparence « {look} »")
}
pub fn too_many_pieces(most: usize) -> String {
    format!("plus de {most} pièces")
}
pub fn in_piece(number: usize, error: &str) -> String {
    format!("pièce {number}, {error}")
}
pub fn too_far(most: impl Display) -> String {
    format!("x et y : pas plus loin que {most} cases")
}
pub fn frames_count(most: usize) -> String {
    format!("frames : il faut 1 à {most} images")
}
pub fn in_frame(number: usize, error: &str) -> String {
    format!("image {number}, {error}")
}
pub fn too_many_rows(most: usize) -> String {
    format!("plus de {most} lignes")
}
pub fn row_too_long(row: usize, most: usize) -> String {
    format!("ligne {row} : plus longue que {most} cases")
}
pub fn cell_without_color(row: usize, cell: usize, letter: char) -> String {
    format!("ligne {row}, case {cell} : il n’y a pas de couleur « {letter} » dans colors")
}
pub fn bad_name(longest: usize) -> String {
    format!("name : il faut 1 à {longest} caractères, sans espaces aux extrémités")
}
pub fn bad_letter(letter: char) -> String {
    format!("« {letter} » ne convient pas : une couleur porte le nom d’une lettre latine ou d’un chiffre")
}
pub fn not_a_color(letter: char, color: &str) -> String {
    format!("« {letter} » : « {color} » n’est pas une couleur, il faut quelque chose comme #ff990a")
}

// Triggers.
pub fn no_thing(id: &str) -> String {
    format!("il n’y a pas d’objet « {id} »")
}
pub fn only_own_thing(id: impl Display) -> String {
    format!("les déclencheurs de « {id} » ne commandent que « {id} »")
}
pub fn thing_without_look(id: &str, look: &str) -> String {
    format!("l’objet « {id} » n’a pas l’apparence « {look} »")
}
pub fn thing_does_not_fill(id: &str) -> String {
    format!("l’objet « {id} » ne se remplit pas")
}
pub fn thing_without_move(id: &str, play: &str) -> String {
    format!("l’objet « {id} » n’a pas le mouvement « {play} »")
}
pub const SCRIPT_BROKE: &str = "Le script a planté.";
pub const OUT_OF_MEMORY: &str = "Le script n’a plus de mémoire : 4 Mo est le maximum.";
pub fn at_line(line: &str, what: &str) -> String {
    format!("Ligne {line} : {what}")
}
pub const SCRIPT_TOO_LONG: &str = "Le fichier dépasse 64 Ko.";
pub const NO_TRIGGER: &str = "Le fichier n’appelle pas trigger(nom, fonction).";
pub fn not_a_boolean(what: &str) -> String {
    format!("la fonction du déclencheur doit renvoyer true ou false, mais elle a renvoyé {what}")
}
pub const STRING_TOO_LONG: &str = "le texte serait trop long";
pub const TOO_SLOW: &str = "le script prend trop de temps, il a 50 ms à chaque fois";
pub const TRIGGER_TWICE: &str = "trigger ne peut être appelé qu’une fois par fichier";
pub const TRIGGER_LATE: &str = "trigger ne peut être appelé que pendant la lecture du fichier, pas après";
pub fn too_many_triggers(most: usize) -> String {
    format!("un objet peut avoir au plus {most} déclencheurs à lui")
}
pub fn trigger_name(longest: usize) -> String {
    format!("le nom du déclencheur doit avoir 1 à {longest} caractères")
}
pub fn no_event(event: &str, all: &str) -> String {
    format!("il n’y a pas d’événement « {event} », il y a {all}")
}
pub fn too_many_on(most: usize) -> String {
    format!("on peut être appelé au plus {most} fois")
}
pub const AFTER_SECONDS: &str = "after attend un nombre de secondes, pas moins de zéro";
pub fn too_many_after(most: usize) -> String {
    format!("after attend déjà {most} fois, c’est le maximum")
}
pub fn too_many_orders(most: usize) -> String {
    format!("on peut donner au plus {most} ordres aux objets à la fois")
}
pub const FILL_SHARE: &str = "fill attend un nombre de 0 à 1";

// The forms for triggers.
pub fn switch_name(most: usize) -> String {
    format!("Un nom pour Raccourcis a de 1 à {most} caractères.")
}
pub const PICK_AN_APP: &str = "Choisis une app.";
pub const PICK_A_DAY: &str = "Choisis au moins un jour.";
pub const NO_SUCH_TIME: &str = "Cette heure n’existe pas.";
pub const NO_SUCH_DATE: &str = "Cette date n’existe pas.";
pub const BATTERY_RANGE: &str = "La batterie va de 0 à 100 %, et le premier nombre est le plus petit.";
pub const ENDS_BEFORE: &str = "La fin est avant le début.";

pub const FORM: Comments = Comments {
    above: "Fait avec un formulaire. Si tu le modifies à la main, le formulaire n’ouvrira plus ce fichier.",
    monday: "À partir de lundi.",
    midnight: "Après minuit : le jour est celui du début.",
    dates: "Mois et jour : 1231 est le 31 décembre.",
    moments: "Mois, jour, heures et minutes, et avant eux l’année s’il y en a une : 12311830 est le 31 décembre à 18:30.",
};

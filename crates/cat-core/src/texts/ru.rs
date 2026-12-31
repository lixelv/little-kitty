use std::fmt::Display;

use super::en::Comments;

// The menu and the windows.
pub const SETTINGS: &str = "Настройки…";
pub const SETTINGS_TITLE: &str = "Настройки котика";
pub const CLICK_THROUGH: &str = "Пропускать клики";
pub const OUTFITS: &str = "Набор";
pub const LANGUAGE: &str = "Язык";
pub const LANGUAGES: [&str; 8] = ["Английский", "Русский", "Немецкий", "Испанский", "Французский", "Японский", "Китайский", "Корейский"];
pub const QUIT: &str = "Выход";
pub fn update_to(version: &str) -> String {
    format!("Обновить до {version}")
}
pub const PICTURE: &str = "Картинка.png";
pub const WHEN_PAGE: &str = "Настройки → «Когда что надевать»";

// The updater.
pub fn not_github(address: &str) -> String {
    format!("Ответ не от GitHub: {address}")
}
pub fn not_downloaded(error: &str) -> String {
    format!("Не скачалось: {error}")
}
pub const NOT_AN_APP: &str = "Котик запущен не из приложения";
pub const AD_HOC: &str = "У этой сборки временная подпись, новую версию не с чем сверить";
pub fn not_written(error: &str) -> String {
    format!("Не получилось записать рядом с приложением: {error}")
}
pub fn wrong_signature(error: &str) -> String {
    format!("Подпись новой версии не та: {error}")
}
pub fn wrong_version(inside: &str, version: &str) -> String {
    format!("В файле версия {inside}, а не {version}")
}

// Files.
pub fn not_a_kitty(ending: &str) -> String {
    format!("Это не файл .{ending}.")
}
pub const NO_SUCH_THING: &str = "Такой вещи нет.";
pub fn too_long(kilobytes: u64) -> String {
    format!("Файл больше {kilobytes} КБ.")
}
pub fn too_many_files(most: usize) -> String {
    format!("Больше {most} нельзя: сначала удали что-нибудь.")
}
pub const NOT_KEPT: &str = "Не получилось сохранить прежнюю версию.";
pub const NO_SUCH_FILE: &str = "Такого файла нет.";
pub const NOT_UTF8: &str = "Это не текст в UTF-8.";
pub fn too_many_own_triggers(most: usize) -> String {
    format!("У вещи больше {most} своих триггеров: столько в один файл не поместится.")
}
pub fn kitty_too_long(megabytes: usize) -> String {
    format!("Файл больше {megabytes} МБ.")
}
pub fn kitty_broken(error: impl Display) -> String {
    format!("Это не файл котика: {error}")
}
pub const KITTY_TOO_NEW: &str = "Файл сделан в более новой версии LittleKitty.";
pub const KITTY_TRIGGERS_TOO_LONG: &str = "Триггеры в файле слишком большие.";

// config.json.
pub fn too_many_outfits(most: usize) -> String {
    format!("наборов больше {most}")
}
pub fn bad_outfit_name(name: &str, longest: usize) -> String {
    format!("имя набора «{name}» не подходит: нужно от 1 до {longest} знаков, без пробелов по краям")
}
pub fn outfit_twice(name: &str) -> String {
    format!("набор «{name}» записан дважды")
}
pub fn in_outfit(name: &str, error: &str) -> String {
    format!("в наборе «{name}»: {error}")
}
pub fn rule_twice(id: impl Display) -> String {
    format!("«{id}» в списке дважды")
}
pub fn rule_without_look(id: impl Display, look: impl Display) -> String {
    format!("у «{id}» нет вида «{look}»")
}
pub fn look_for_always(id: impl Display) -> String {
    format!("у «{id}» вид на «always» пишется в «style»")
}
pub const NONE_IS_ALWAYS: &str = "у «none» может быть только условие «always»";
pub const NO_NONE: &str = "в списке нет «none»";

// Ids.
pub fn bad_id(id: &str, own: &str, longest: usize) -> String {
    format!("«{id}» не подходит: нужно «{own}» и дальше до {longest} строчных латинских букв, цифр и дефисов")
}
pub fn not_changeable(id: &str) -> String {
    format!("«{id}» изменить нельзя: из вещей приложения меняются только простые, на голову и на шею")
}
pub fn bad_look(look: &str) -> String {
    format!("вида «{look}» быть не может")
}

// Things of one's own.
pub fn bad_format(format: impl Display, needed: impl Display) -> String {
    format!("format {format} этой версии незнаком, нужен {needed}")
}
pub const BAD_PARTS: &str = "parts: нужна хотя бы одна часть тела, и каждая один раз";
pub const NO_OWN_FIRE: &str = "parts: горение своим не бывает";
pub fn too_many_colors(most: usize) -> String {
    format!("colors: больше {most} цветов")
}
pub fn desk_without_color(letter: char) -> String {
    format!("colors: у клавиатуры нет цвета «{letter}», нужны o (контур), k (между клавишами), K (клавиши) и P (нажатая)")
}
pub fn looks_count(most: usize) -> String {
    format!("looks: нужно от 1 до {most} видов")
}
pub fn look_locked(id: impl Display) -> String {
    format!("вид «{id}» ещё закрыт")
}
pub fn thing_locked(id: impl Display) -> String {
    format!("«{id}» ещё закрыта: изменить её можно, когда она откроется")
}
pub fn too_many_moves(most: usize) -> String {
    format!("moves: больше {most} движений")
}
pub fn in_look(id: impl Display, error: &str) -> String {
    format!("вид «{id}»: {error}")
}
pub const LOOK_TWICE: &str = "записан дважды";
pub fn unknown_color(letter: char) -> String {
    format!("цвета «{letter}» нет в colors самой вещи")
}
pub fn in_move(id: impl Display, error: &str) -> String {
    format!("движение «{id}»: {error}")
}
pub const MOVE_TWICE: &str = "записано дважды";
pub const FROM_WITH_TO: &str = "from и to бывают только вместе";
pub const FROM_IS_TO: &str = "from и to это один и тот же вид";
pub fn no_look(look: impl Display) -> String {
    format!("вида «{look}» нет")
}
pub fn too_many_pieces(most: usize) -> String {
    format!("больше {most} кусков")
}
pub fn in_piece(number: usize, error: &str) -> String {
    format!("кусок {number}, {error}")
}
pub fn too_far(most: impl Display) -> String {
    format!("x и y: не дальше {most} клеток")
}
pub fn frames_count(most: usize) -> String {
    format!("frames: нужно от 1 до {most} кадров")
}
pub fn in_frame(number: usize, error: &str) -> String {
    format!("кадр {number}, {error}")
}
pub fn too_many_rows(most: usize) -> String {
    format!("больше {most} строк")
}
pub fn row_too_long(row: usize, most: usize) -> String {
    format!("строка {row}: длиннее {most} клеток")
}
pub fn cell_without_color(row: usize, cell: usize, letter: char) -> String {
    format!("строка {row}, клетка {cell}: цвета «{letter}» нет в colors")
}
pub fn bad_name(longest: usize) -> String {
    format!("name: нужно от 1 до {longest} знаков, без пробелов по краям")
}
pub fn bad_letter(letter: char) -> String {
    format!("«{letter}» не подходит: цвет зовут латинской буквой или цифрой")
}
pub fn not_a_color(letter: char, color: &str) -> String {
    format!("«{letter}»: «{color}» это не цвет, нужно как #ff990a")
}

// Triggers.
pub fn no_thing(id: &str) -> String {
    format!("вещи «{id}» нет")
}
pub fn only_own_thing(id: impl Display) -> String {
    format!("триггеры вещи «{id}» управляют только ей самой")
}
pub fn thing_without_look(id: &str, look: &str) -> String {
    format!("у вещи «{id}» нет вида «{look}»")
}
pub fn thing_does_not_fill(id: &str) -> String {
    format!("вещь «{id}» не наполняется")
}
pub fn thing_without_move(id: &str, play: &str) -> String {
    format!("у вещи «{id}» нет движения «{play}»")
}
pub const SCRIPT_BROKE: &str = "Скрипт сломался.";
pub const OUT_OF_MEMORY: &str = "Скрипту не хватило памяти: можно не больше 4 МБ.";
pub fn at_line(line: &str, what: &str) -> String {
    format!("Строка {line}: {what}")
}
pub const SCRIPT_TOO_LONG: &str = "Файл больше 64 КБ.";
pub const NO_TRIGGER: &str = "В файле нет вызова trigger(название, функция).";
pub fn not_a_boolean(what: &str) -> String {
    format!("функция триггера должна вернуть true или false, а вернула {what}")
}
pub const STRING_TOO_LONG: &str = "получится слишком длинная строка";
pub const TOO_SLOW: &str = "скрипт считает слишком долго, на один раз ему даётся 50 мс";
pub const TRIGGER_TWICE: &str = "trigger можно вызвать только один раз в файле";
pub const TRIGGER_LATE: &str = "trigger можно вызывать, только пока файл читается, а не позже";
pub fn too_many_triggers(most: usize) -> String {
    format!("у одной вещи может быть не больше {most} своих триггеров")
}
pub fn trigger_name(longest: usize) -> String {
    format!("название триггера должно быть от 1 до {longest} знаков")
}
pub fn no_event(event: &str, all: &str) -> String {
    format!("события «{event}» нет, есть {all}")
}
pub fn too_many_on(most: usize) -> String {
    format!("on можно вызвать не больше {most} раз")
}
pub const AFTER_SECONDS: &str = "after ждёт число секунд, не меньше нуля";
pub fn too_many_after(most: usize) -> String {
    format!("after ждёт уже {most} раза, больше нельзя")
}
pub fn too_many_orders(most: usize) -> String {
    format!("за один раз можно не больше {most} приказов вещам")
}
pub const FILL_SHARE: &str = "fill ждёт число от 0 до 1";

// The forms for triggers.
pub fn switch_name(most: usize) -> String {
    format!("В названии для «Команд» от 1 до {most} символов.")
}
pub const PICK_AN_APP: &str = "Выбери приложение.";
pub const PICK_A_DAY: &str = "Выбери хотя бы один день.";
pub const NO_SUCH_TIME: &str = "Такого времени нет.";
pub const NO_SUCH_DATE: &str = "Такой даты нет.";
pub const BATTERY_RANGE: &str = "Заряд бывает от 0 до 100 %, и первое число не больше второго.";
pub const ENDS_BEFORE: &str = "Конец раньше начала.";

/// As they have been since 0.6.0: see the English ones.
pub const FORM: Comments = Comments {
    above: "Сделано по шаблону. Если поправить руками, форма этот файл больше не откроет.",
    monday: "С понедельника.",
    midnight: "За полночь: день тот, когда началось.",
    dates: "Месяц и число: 1231 это 31 декабря.",
    moments: "Месяц, число, часы и минуты, а если есть год, он первый: 12311830 это 31 декабря, 18:30.",
};

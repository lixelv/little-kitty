use std::fmt::Display;

use super::en::Comments;

// The menu and the windows.
pub const SETTINGS: &str = "設定…";
pub const SETTINGS_TITLE: &str = "にゃんこの設定";
pub const CLICK_THROUGH: &str = "クリックを通す";
pub const OUTFITS: &str = "コーデ";
pub const LANGUAGE: &str = "言語";
pub const LANGUAGES: [&str; 8] = ["英語", "ロシア語", "ドイツ語", "スペイン語", "フランス語", "日本語", "中国語", "韓国語"];
pub const QUIT: &str = "終了";
pub fn update_to(version: &str) -> String {
    format!("{version}にアップデート")
}
pub const PICTURE: &str = "画像.png";
pub const WHEN_PAGE: &str = "設定 →「何をいつ身につけるか」";

// The updater.
pub fn not_github(address: &str) -> String {
    format!("GitHubからの返事ではありません：{address}")
}
pub fn not_downloaded(error: &str) -> String {
    format!("ダウンロードできませんでした：{error}")
}
pub const NOT_AN_APP: &str = "猫がアプリから起動されていません";
pub const AD_HOC: &str = "このビルドの署名は仮のものなので、新しいバージョンと照合できません";
pub fn not_written(error: &str) -> String {
    format!("アプリの隣に書き込めませんでした：{error}")
}
pub fn wrong_signature(error: &str) -> String {
    format!("新しいバージョンの署名が違います：{error}")
}
pub fn wrong_version(inside: &str, version: &str) -> String {
    format!("ファイルのバージョンは{version}ではなく{inside}です")
}

// Files.
pub fn not_a_kitty(ending: &str) -> String {
    format!(".{ending}ファイルではありません。")
}
pub const NO_SUCH_THING: &str = "そのアイテムはありません。";
pub fn too_long(kilobytes: u64) -> String {
    format!("ファイルが{kilobytes} KBを超えています。")
}
pub fn too_many_files(most: usize) -> String {
    format!("{most}個までしか作れません。先に何か削除してください。")
}
pub const NOT_KEPT: &str = "前のバージョンを残せませんでした。";
pub const NO_SUCH_FILE: &str = "そのファイルはありません。";
pub const NOT_UTF8: &str = "UTF-8のテキストではありません。";
pub fn too_many_own_triggers(most: usize) -> String {
    format!("このアイテムには自作のトリガーが{most}個より多くあり、1つのファイルに入りません。")
}
pub fn kitty_too_long(megabytes: usize) -> String {
    format!("ファイルが{megabytes} MBを超えています。")
}
pub fn kitty_broken(error: impl Display) -> String {
    format!("kittyファイルではありません：{error}")
}
pub const KITTY_TOO_NEW: &str = "このファイルは、より新しいバージョンのLittleKittyで作られています。";
pub const KITTY_TRIGGERS_TOO_LONG: &str = "ファイルの中のトリガーが大きすぎます。";

// config.json.
pub fn too_many_outfits(most: usize) -> String {
    format!("コーデが{most}個を超えています")
}
pub fn bad_outfit_name(name: &str, longest: usize) -> String {
    format!("コーデの名前「{name}」は使えません。1〜{longest}文字で、両端に空白を入れないでください")
}
pub fn outfit_twice(name: &str) -> String {
    format!("コーデ「{name}」が2つあります")
}
pub fn in_outfit(name: &str, error: &str) -> String {
    format!("コーデ「{name}」：{error}")
}
pub fn rule_twice(id: impl Display) -> String {
    format!("「{id}」がリストに2回あります")
}
pub fn rule_without_look(id: impl Display, look: impl Display) -> String {
    format!("「{id}」に見た目「{look}」はありません")
}
pub fn look_for_always(id: impl Display) -> String {
    format!("「always」のときの「{id}」の見た目は「style」に書きます")
}
pub const NONE_IS_ALWAYS: &str = "「none」の条件は「always」だけです";
pub const NO_NONE: &str = "リストに「none」がありません";

// Ids.
pub fn bad_id(id: &str, own: &str, longest: usize) -> String {
    format!("「{id}」は使えません。「{own}」のあとに、小文字のラテン文字、数字、ハイフンを{longest}文字まで続けてください")
}
pub fn not_changeable(id: &str) -> String {
    format!("「{id}」は変更できません。アプリのアイテムで変更できるのは、頭と首のシンプルなものだけです")
}
pub fn bad_look(look: &str) -> String {
    format!("見た目「{look}」は作れません")
}

// Things of one's own.
pub fn bad_format(format: impl Display, needed: impl Display) -> String {
    format!("このバージョンは形式{format}を知りません。{needed}にしてください")
}
pub const BAD_PARTS: &str = "parts：体の場所が少なくとも1つ必要で、それぞれ1回だけです";
pub const NO_OWN_FIRE: &str = "parts：炎は自作できません";
pub fn too_many_colors(most: usize) -> String {
    format!("colors：色が{most}個を超えています")
}
pub fn desk_without_color(letter: char) -> String {
    format!("colors：キーボードに色「{letter}」がありません。o（輪郭）、k（キーの間）、K（キー）、P（押したキー）が必要です")
}
pub fn looks_count(most: usize) -> String {
    format!("looks：見た目は1〜{most}個必要です")
}
pub fn look_locked(id: impl Display) -> String {
    format!("見た目「{id}」はまだロックされています")
}
pub fn thing_locked(id: impl Display) -> String {
    format!("「{id}」はまだロックされています。開いたら変更できます")
}
pub fn too_many_moves(most: usize) -> String {
    format!("moves：動きが{most}個を超えています")
}
pub fn in_look(id: impl Display, error: &str) -> String {
    format!("見た目「{id}」：{error}")
}
pub const LOOK_TWICE: &str = "2つあります";
pub fn unknown_color(letter: char) -> String {
    format!("アイテムのcolorsに色「{letter}」がありません")
}
pub fn in_move(id: impl Display, error: &str) -> String {
    format!("動き「{id}」：{error}")
}
pub const MOVE_TWICE: &str = "2つあります";
pub const FROM_WITH_TO: &str = "fromとtoは両方一緒に書きます";
pub const FROM_IS_TO: &str = "fromとtoが同じ見た目です";
pub fn no_look(look: impl Display) -> String {
    format!("見た目「{look}」はありません")
}
pub fn too_many_pieces(most: usize) -> String {
    format!("パーツが{most}個を超えています")
}
pub fn in_piece(number: usize, error: &str) -> String {
    format!("パーツ{number}、{error}")
}
pub fn too_far(most: impl Display) -> String {
    format!("xとy：{most}マスより遠くには置けません")
}
pub fn frames_count(most: usize) -> String {
    format!("frames：コマは1〜{most}個必要です")
}
pub fn in_frame(number: usize, error: &str) -> String {
    format!("コマ{number}、{error}")
}
pub fn too_many_rows(most: usize) -> String {
    format!("{most}行を超えています")
}
pub fn row_too_long(row: usize, most: usize) -> String {
    format!("{row}行目：{most}マスを超えています")
}
pub fn cell_without_color(row: usize, cell: usize, letter: char) -> String {
    format!("{row}行目、{cell}マス目：colorsに色「{letter}」がありません")
}
pub fn bad_name(longest: usize) -> String {
    format!("name：1〜{longest}文字で、両端に空白を入れないでください")
}
pub fn bad_letter(letter: char) -> String {
    format!("「{letter}」は使えません。色の名前はラテン文字か数字1文字です")
}
pub fn not_a_color(letter: char, color: &str) -> String {
    format!("「{letter}」：「{color}」は色ではありません。#ff990aのように書きます")
}

// Triggers.
pub fn no_thing(id: &str) -> String {
    format!("アイテム「{id}」はありません")
}
pub fn only_own_thing(id: impl Display) -> String {
    format!("「{id}」の専用トリガーが動かせるのは「{id}」だけです")
}
pub fn thing_without_look(id: &str, look: &str) -> String {
    format!("アイテム「{id}」に見た目「{look}」はありません")
}
pub fn thing_does_not_fill(id: &str) -> String {
    format!("アイテム「{id}」は中身の量を変えられません")
}
pub fn thing_without_move(id: &str, play: &str) -> String {
    format!("アイテム「{id}」に動き「{play}」はありません")
}
pub const SCRIPT_BROKE: &str = "スクリプトが壊れました。";
pub const OUT_OF_MEMORY: &str = "スクリプトのメモリが足りません。使えるのは4 MBまでです。";
pub fn at_line(line: &str, what: &str) -> String {
    format!("{line}行目：{what}")
}
pub const SCRIPT_TOO_LONG: &str = "ファイルが64 KBを超えています。";
pub const NO_TRIGGER: &str = "ファイルがtrigger(名前, 関数)を呼んでいません。";
pub fn not_a_boolean(what: &str) -> String {
    format!("トリガーの関数はtrueかfalseを返す必要がありますが、{what}を返しました")
}
pub const STRING_TOO_LONG: &str = "文字列が長くなりすぎます";
pub const TOO_SLOW: &str = "スクリプトに時間がかかりすぎています。1回に使えるのは50ミリ秒です";
pub const TRIGGER_TWICE: &str = "triggerはファイルの中で一度しか呼べません";
pub const TRIGGER_LATE: &str = "triggerはファイルの読み込み中にだけ呼べます。あとからは呼べません";
pub fn too_many_triggers(most: usize) -> String {
    format!("1つのアイテムが持てる専用トリガーは{most}個までです")
}
pub fn trigger_name(longest: usize) -> String {
    format!("トリガーの名前は1〜{longest}文字にしてください")
}
pub fn no_event(event: &str, all: &str) -> String {
    format!("イベント「{event}」はありません。あるのは{all}です")
}
pub fn too_many_on(most: usize) -> String {
    format!("onを呼べるのは{most}回までです")
}
pub const AFTER_SECONDS: &str = "afterには0以上の秒数が必要です";
pub fn too_many_after(most: usize) -> String {
    format!("afterはすでに{most}回待っていて、これが上限です")
}
pub fn too_many_orders(most: usize) -> String {
    format!("アイテムへの指示は一度に{most}個までです")
}
pub const FILL_SHARE: &str = "fillには0から1までの数が必要です";

// The forms for triggers.
pub fn switch_name(most: usize) -> String {
    format!("「ショートカット」用の名前は1〜{most}文字です。")
}
pub const PICK_AN_APP: &str = "アプリを選んでください。";
pub const PICK_A_DAY: &str = "曜日を少なくとも1つ選んでください。";
pub const NO_SUCH_TIME: &str = "その時刻はありません。";
pub const NO_SUCH_DATE: &str = "その日付はありません。";
pub const BATTERY_RANGE: &str = "バッテリー残量は0〜100%で、最初の数を小さいほうにしてください。";
pub const ENDS_BEFORE: &str = "終わりが始まりより前です。";

pub const FORM: Comments = Comments {
    above: "フォームで作りました。手で書き換えると、フォームではこのファイルを開けなくなります。",
    monday: "月曜日から。",
    midnight: "真夜中を過ぎたら、曜日は始まった日のものです。",
    dates: "月と日：1231は12月31日です。",
    moments: "月、日、時、分。年があれば最初に付きます：12311830は12月31日18:30です。",
};

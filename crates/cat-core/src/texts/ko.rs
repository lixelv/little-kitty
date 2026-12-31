use std::fmt::Display;

use super::en::Comments;

// The menu and the windows.
pub const SETTINGS: &str = "설정…";
pub const SETTINGS_TITLE: &str = "야옹이 설정";
pub const CLICK_THROUGH: &str = "클릭 통과시키기";
pub const OUTFITS: &str = "코디";
pub const LANGUAGE: &str = "언어";
pub const LANGUAGES: [&str; 8] = ["영어", "러시아어", "독일어", "스페인어", "프랑스어", "일본어", "중국어", "한국어"];
pub const QUIT: &str = "종료";
pub fn update_to(version: &str) -> String {
    format!("{version} 버전으로 업데이트")
}
pub const PICTURE: &str = "그림.png";
pub const WHEN_PAGE: &str = "설정 → ‘언제 무엇을 입을지’";

// The updater.
pub fn not_github(address: &str) -> String {
    format!("GitHub에서 온 응답이 아니에요: {address}")
}
pub fn not_downloaded(error: &str) -> String {
    format!("다운로드하지 못했어요: {error}")
}
pub const NOT_AN_APP: &str = "고양이가 앱에서 시작되지 않았어요";
pub const AD_HOC: &str = "이 빌드는 임시 서명이라 새 버전과 대조할 수 없어요";
pub fn not_written(error: &str) -> String {
    format!("앱 옆에 파일을 쓰지 못했어요: {error}")
}
pub fn wrong_signature(error: &str) -> String {
    format!("새 버전의 서명이 달라요: {error}")
}
pub fn wrong_version(inside: &str, version: &str) -> String {
    format!("파일에 든 버전은 {version}이 아니라 {inside}이에요")
}

// Files.
pub fn not_a_kitty(ending: &str) -> String {
    format!(".{ending} 파일이 아니에요.")
}
pub const NO_SUCH_THING: &str = "그런 아이템은 없어요.";
pub fn too_long(kilobytes: u64) -> String {
    format!("파일이 {kilobytes}KB보다 커요.")
}
pub fn too_many_files(most: usize) -> String {
    format!("{most}개까지만 만들 수 있어요. 먼저 무언가를 삭제하세요.")
}
pub const NOT_KEPT: &str = "이전 버전을 남겨 두지 못했어요.";
pub const NO_SUCH_FILE: &str = "그런 파일은 없어요.";
pub const NOT_UTF8: &str = "UTF-8 텍스트가 아니에요.";
pub fn too_many_own_triggers(most: usize) -> String {
    format!("이 아이템에는 직접 만든 트리거가 {most}개보다 많아서 한 파일에 들어가지 않아요.")
}
pub fn kitty_too_long(megabytes: usize) -> String {
    format!("파일이 {megabytes}MB보다 커요.")
}
pub fn kitty_broken(error: impl Display) -> String {
    format!("kitty 파일이 아니에요: {error}")
}
pub const KITTY_TOO_NEW: &str = "더 새로운 버전의 LittleKitty에서 만든 파일이에요.";
pub const KITTY_TRIGGERS_TOO_LONG: &str = "파일에 든 트리거가 너무 커요.";

// config.json.
pub fn too_many_outfits(most: usize) -> String {
    format!("코디가 {most}개보다 많아요")
}
pub fn bad_outfit_name(name: &str, longest: usize) -> String {
    format!("코디 이름 ‘{name}’은(는) 쓸 수 없어요. 1~{longest}자여야 하고 양 끝에 공백이 없어야 해요")
}
pub fn outfit_twice(name: &str) -> String {
    format!("코디 ‘{name}’이(가) 두 번 나와요")
}
pub fn in_outfit(name: &str, error: &str) -> String {
    format!("코디 ‘{name}’: {error}")
}
pub fn rule_twice(id: impl Display) -> String {
    format!("‘{id}’이(가) 목록에 두 번 있어요")
}
pub fn rule_without_look(id: impl Display, look: impl Display) -> String {
    format!("‘{id}’에는 ‘{look}’ 모양이 없어요")
}
pub fn look_for_always(id: impl Display) -> String {
    format!("‘always’일 때 ‘{id}’의 모양은 ‘style’에 적어요")
}
pub const NONE_IS_ALWAYS: &str = "‘none’의 조건은 ‘always’뿐이에요";
pub const NO_NONE: &str = "목록에 ‘none’이 없어요";

// Ids.
pub fn bad_id(id: &str, own: &str, longest: usize) -> String {
    format!("‘{id}’은(는) 쓸 수 없어요. ‘{own}’ 다음에 라틴 소문자, 숫자, 하이픈을 {longest}자까지 쓰세요")
}
pub fn not_changeable(id: &str) -> String {
    format!("‘{id}’ 아이템은 바꿀 수 없어요. 앱의 아이템 중에는 머리와 목에 쓰는 단순한 것만 바꿀 수 있어요")
}
pub fn bad_look(look: &str) -> String {
    format!("‘{look}’ 모양은 있을 수 없어요")
}

// Things of one's own.
pub fn bad_format(format: impl Display, needed: impl Display) -> String {
    format!("이 버전은 형식 {format}을(를) 몰라요. {needed}이어야 해요")
}
pub const BAD_PARTS: &str = "parts: 몸의 자리가 하나 이상 필요하고, 각각 한 번만 쓸 수 있어요";
pub const NO_OWN_FIRE: &str = "parts: 불꽃은 직접 만들 수 없어요";
pub fn too_many_colors(most: usize) -> String {
    format!("colors: 색이 {most}개보다 많아요")
}
pub fn desk_without_color(letter: char) -> String {
    format!("colors: 키보드에 ‘{letter}’ 색이 없어요. o(윤곽선), k(키 사이), K(키), P(눌린 키)가 필요해요")
}
pub fn looks_count(most: usize) -> String {
    format!("looks: 모양이 1~{most}개 필요해요")
}
pub fn look_locked(id: impl Display) -> String {
    format!("‘{id}’ 모양은 아직 잠겨 있어요")
}
pub fn thing_locked(id: impl Display) -> String {
    format!("‘{id}’ 아이템은 아직 잠겨 있어요. 열리면 바꿀 수 있어요")
}
pub fn too_many_moves(most: usize) -> String {
    format!("moves: 움직임이 {most}개보다 많아요")
}
pub fn in_look(id: impl Display, error: &str) -> String {
    format!("모양 ‘{id}’: {error}")
}
pub const LOOK_TWICE: &str = "두 번 나와요";
pub fn unknown_color(letter: char) -> String {
    format!("아이템의 colors에 ‘{letter}’ 색이 없어요")
}
pub fn in_move(id: impl Display, error: &str) -> String {
    format!("움직임 ‘{id}’: {error}")
}
pub const MOVE_TWICE: &str = "두 번 나와요";
pub const FROM_WITH_TO: &str = "from과 to는 함께 써야 해요";
pub const FROM_IS_TO: &str = "from과 to가 같은 모양이에요";
pub fn no_look(look: impl Display) -> String {
    format!("‘{look}’ 모양이 없어요")
}
pub fn too_many_pieces(most: usize) -> String {
    format!("조각이 {most}개보다 많아요")
}
pub fn in_piece(number: usize, error: &str) -> String {
    format!("조각 {number}, {error}")
}
pub fn too_far(most: impl Display) -> String {
    format!("x와 y: {most}칸보다 멀 수 없어요")
}
pub fn frames_count(most: usize) -> String {
    format!("frames: 프레임이 1~{most}개 필요해요")
}
pub fn in_frame(number: usize, error: &str) -> String {
    format!("프레임 {number}, {error}")
}
pub fn too_many_rows(most: usize) -> String {
    format!("{most}행보다 많아요")
}
pub fn row_too_long(row: usize, most: usize) -> String {
    format!("{row}행: {most}칸보다 길어요")
}
pub fn cell_without_color(row: usize, cell: usize, letter: char) -> String {
    format!("{row}행 {cell}칸: colors에 ‘{letter}’ 색이 없어요")
}
pub fn bad_name(longest: usize) -> String {
    format!("name: 1~{longest}자가 필요하고 양 끝에 공백이 없어야 해요")
}
pub fn bad_letter(letter: char) -> String {
    format!("‘{letter}’은(는) 쓸 수 없어요. 색 이름은 라틴 문자나 숫자 하나예요")
}
pub fn not_a_color(letter: char, color: &str) -> String {
    format!("‘{letter}’: ‘{color}’은(는) 색이 아니에요. #ff990a처럼 써야 해요")
}

// Triggers.
pub fn no_thing(id: &str) -> String {
    format!("‘{id}’ 아이템이 없어요")
}
pub fn only_own_thing(id: impl Display) -> String {
    format!("‘{id}’의 전용 트리거는 ‘{id}’만 움직일 수 있어요")
}
pub fn thing_without_look(id: &str, look: &str) -> String {
    format!("‘{id}’ 아이템에는 ‘{look}’ 모양이 없어요")
}
pub fn thing_does_not_fill(id: &str) -> String {
    format!("‘{id}’ 아이템은 채울 수 없어요")
}
pub fn thing_without_move(id: &str, play: &str) -> String {
    format!("‘{id}’ 아이템에는 ‘{play}’ 움직임이 없어요")
}
pub const SCRIPT_BROKE: &str = "스크립트가 고장 났어요.";
pub const OUT_OF_MEMORY: &str = "스크립트의 메모리가 모자라요. 4MB까지 쓸 수 있어요.";
pub fn at_line(line: &str, what: &str) -> String {
    format!("{line}번째 줄: {what}")
}
pub const SCRIPT_TOO_LONG: &str = "파일이 64KB보다 커요.";
pub const NO_TRIGGER: &str = "파일이 trigger(이름, 함수)를 호출하지 않아요.";
pub fn not_a_boolean(what: &str) -> String {
    format!("트리거 함수는 true나 false를 돌려줘야 하는데 {what}을(를) 돌려줬어요")
}
pub const STRING_TOO_LONG: &str = "문자열이 너무 길어져요";
pub const TOO_SLOW: &str = "스크립트가 너무 오래 걸려요. 한 번에 50ms까지예요";
pub const TRIGGER_TWICE: &str = "trigger는 파일에서 한 번만 호출할 수 있어요";
pub const TRIGGER_LATE: &str = "trigger는 파일을 읽는 동안에만 호출할 수 있고, 나중에는 안 돼요";
pub fn too_many_triggers(most: usize) -> String {
    format!("아이템 하나에 전용 트리거는 {most}개까지예요")
}
pub fn trigger_name(longest: usize) -> String {
    format!("트리거 이름은 1~{longest}자여야 해요")
}
pub fn no_event(event: &str, all: &str) -> String {
    format!("‘{event}’ 이벤트는 없어요. 있는 것은 {all}이에요")
}
pub fn too_many_on(most: usize) -> String {
    format!("on은 {most}번까지 호출할 수 있어요")
}
pub const AFTER_SECONDS: &str = "after에는 0 이상의 초가 필요해요";
pub fn too_many_after(most: usize) -> String {
    format!("after가 이미 {most}번 기다리고 있어요. 이게 한도예요")
}
pub fn too_many_orders(most: usize) -> String {
    format!("아이템에는 한 번에 {most}개까지 시킬 수 있어요")
}
pub const FILL_SHARE: &str = "fill에는 0에서 1 사이의 숫자가 필요해요";

// The forms for triggers.
pub fn switch_name(most: usize) -> String {
    format!("단축어용 이름은 1~{most}자예요.")
}
pub const PICK_AN_APP: &str = "앱을 고르세요.";
pub const PICK_A_DAY: &str = "요일을 하나 이상 고르세요.";
pub const NO_SUCH_TIME: &str = "그런 시간은 없어요.";
pub const NO_SUCH_DATE: &str = "그런 날짜는 없어요.";
pub const BATTERY_RANGE: &str = "배터리 잔량은 0~100%이고, 첫 번째 숫자가 더 작아야 해요.";
pub const ENDS_BEFORE: &str = "끝이 시작보다 빨라요.";

pub const FORM: Comments = Comments {
    above: "양식으로 만들었어요. 손으로 고치면 양식에서 이 파일을 더는 열 수 없어요.",
    monday: "월요일부터.",
    midnight: "자정이 지나면 요일은 시작한 날 기준이에요.",
    dates: "월과 일: 1231은 12월 31일이에요.",
    moments: "월, 일, 시, 분이고 연도가 있으면 맨 앞에 와요: 12311830은 12월 31일 18:30이에요.",
};

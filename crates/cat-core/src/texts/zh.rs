use std::fmt::Display;

use super::en::Comments;

// The menu and the windows.
pub const SETTINGS: &str = "设置…";
pub const SETTINGS_TITLE: &str = "小猫设置";
pub const CLICK_THROUGH: &str = "让点击穿过";
pub const OUTFITS: &str = "套装";
pub const LANGUAGE: &str = "语言";
pub const LANGUAGES: [&str; 8] = ["英语", "俄语", "德语", "西班牙语", "法语", "日语", "中文", "韩语"];
pub const QUIT: &str = "退出";
pub fn update_to(version: &str) -> String {
    format!("更新到 {version}")
}
pub const PICTURE: &str = "图片.png";
pub const WHEN_PAGE: &str = "设置 →“什么时候穿什么”";

// The updater.
pub fn not_github(address: &str) -> String {
    format!("响应不是来自 GitHub：{address}")
}
pub fn not_downloaded(error: &str) -> String {
    format!("下载失败：{error}")
}
pub const NOT_AN_APP: &str = "小猫不是从应用启动的";
pub const AD_HOC: &str = "这个版本使用临时签名，无法用来核对新版本";
pub fn not_written(error: &str) -> String {
    format!("无法在应用旁边写入文件：{error}")
}
pub fn wrong_signature(error: &str) -> String {
    format!("新版本的签名不同：{error}")
}
pub fn wrong_version(inside: &str, version: &str) -> String {
    format!("文件里的版本是 {inside}，不是 {version}")
}

// Files.
pub fn not_a_kitty(ending: &str) -> String {
    format!("这不是 .{ending} 文件。")
}
pub const NO_SUCH_THING: &str = "没有这件物品。";
pub fn too_long(kilobytes: u64) -> String {
    format!("文件超过 {kilobytes} KB。")
}
pub fn too_many_files(most: usize) -> String {
    format!("最多只能有 {most} 个：请先删除一些。")
}
pub const NOT_KEPT: &str = "无法保留上一个版本。";
pub const NO_SUCH_FILE: &str = "没有这个文件。";
pub const NOT_UTF8: &str = "这不是 UTF-8 文本。";
pub fn too_many_own_triggers(most: usize) -> String {
    format!("这件物品有超过 {most} 个自制触发器：一个文件装不下。")
}
pub fn kitty_too_long(megabytes: usize) -> String {
    format!("文件超过 {megabytes} MB。")
}
pub fn kitty_broken(error: impl Display) -> String {
    format!("这不是 kitty 文件：{error}")
}
pub const KITTY_TOO_NEW: &str = "这个文件是用更新版本的 LittleKitty 制作的。";
pub const KITTY_TRIGGERS_TOO_LONG: &str = "文件里的触发器太大了。";

// config.json.
pub fn too_many_outfits(most: usize) -> String {
    format!("套装超过 {most} 套")
}
pub fn bad_outfit_name(name: &str, longest: usize) -> String {
    format!("套装名称“{name}”不合适：需要 1 到 {longest} 个字符，首尾不能有空格")
}
pub fn outfit_twice(name: &str) -> String {
    format!("套装“{name}”出现了两次")
}
pub fn in_outfit(name: &str, error: &str) -> String {
    format!("套装“{name}”：{error}")
}
pub fn rule_twice(id: impl Display) -> String {
    format!("“{id}”在列表里出现了两次")
}
pub fn rule_without_look(id: impl Display, look: impl Display) -> String {
    format!("“{id}”没有外观“{look}”")
}
pub fn look_for_always(id: impl Display) -> String {
    format!("“{id}”在“always”时的外观应写在“style”里")
}
pub const NONE_IS_ALWAYS: &str = "“none”只能有条件“always”";
pub const NO_NONE: &str = "列表里没有“none”";

// Ids.
pub fn bad_id(id: &str, own: &str, longest: usize) -> String {
    format!("“{id}”不合适：必须是“{own}”，后面最多 {longest} 个小写拉丁字母、数字和连字符")
}
pub fn not_changeable(id: &str) -> String {
    format!("“{id}”不能修改：应用自带的物品里，只有头上和脖子上的简单物品可以修改")
}
pub fn bad_look(look: &str) -> String {
    format!("不能有外观“{look}”")
}

// Things of one's own.
pub fn bad_format(format: impl Display, needed: impl Display) -> String {
    format!("此版本不认识格式 {format}，应为 {needed}")
}
pub const BAD_PARTS: &str = "parts：至少需要一个身体部位，而且每个只能出现一次";
pub const NO_OWN_FIRE: &str = "parts：不能自制燃烧效果";
pub fn too_many_colors(most: usize) -> String {
    format!("colors：颜色超过 {most} 种")
}
pub fn desk_without_color(letter: char) -> String {
    format!("colors：键盘缺少颜色“{letter}”，它需要 o（轮廓）、k（按键之间）、K（按键）和 P（按下的键）")
}
pub fn looks_count(most: usize) -> String {
    format!("looks：需要 1 到 {most} 个外观")
}
pub fn look_locked(id: impl Display) -> String {
    format!("外观“{id}”还没有解锁")
}
pub fn thing_locked(id: impl Display) -> String {
    format!("“{id}”还没有解锁：解锁后才能修改")
}
pub fn too_many_moves(most: usize) -> String {
    format!("moves：动作超过 {most} 个")
}
pub fn in_look(id: impl Display, error: &str) -> String {
    format!("外观“{id}”：{error}")
}
pub const LOOK_TWICE: &str = "出现了两次";
pub fn unknown_color(letter: char) -> String {
    format!("物品的 colors 里没有颜色“{letter}”")
}
pub fn in_move(id: impl Display, error: &str) -> String {
    format!("动作“{id}”：{error}")
}
pub const MOVE_TWICE: &str = "出现了两次";
pub const FROM_WITH_TO: &str = "from 和 to 必须一起使用";
pub const FROM_IS_TO: &str = "from 和 to 是同一个外观";
pub fn no_look(look: impl Display) -> String {
    format!("没有外观“{look}”")
}
pub fn too_many_pieces(most: usize) -> String {
    format!("部件超过 {most} 个")
}
pub fn in_piece(number: usize, error: &str) -> String {
    format!("部件 {number}，{error}")
}
pub fn too_far(most: impl Display) -> String {
    format!("x 和 y：不能超过 {most} 格")
}
pub fn frames_count(most: usize) -> String {
    format!("frames：需要 1 到 {most} 帧")
}
pub fn in_frame(number: usize, error: &str) -> String {
    format!("第 {number} 帧，{error}")
}
pub fn too_many_rows(most: usize) -> String {
    format!("超过 {most} 行")
}
pub fn row_too_long(row: usize, most: usize) -> String {
    format!("第 {row} 行：超过 {most} 格")
}
pub fn cell_without_color(row: usize, cell: usize, letter: char) -> String {
    format!("第 {row} 行第 {cell} 格：colors 里没有颜色“{letter}”")
}
pub fn bad_name(longest: usize) -> String {
    format!("name：需要 1 到 {longest} 个字符，首尾不能有空格")
}
pub fn bad_letter(letter: char) -> String {
    format!("“{letter}”不合适：颜色要用一个拉丁字母或数字命名")
}
pub fn not_a_color(letter: char, color: &str) -> String {
    format!("“{letter}”：“{color}”不是颜色，应写成 #ff990a 这样")
}

// Triggers.
pub fn no_thing(id: &str) -> String {
    format!("没有物品“{id}”")
}
pub fn only_own_thing(id: impl Display) -> String {
    format!("“{id}”的专属触发器只能控制“{id}”自己")
}
pub fn thing_without_look(id: &str, look: &str) -> String {
    format!("物品“{id}”没有外观“{look}”")
}
pub fn thing_does_not_fill(id: &str) -> String {
    format!("物品“{id}”不能装东西")
}
pub fn thing_without_move(id: &str, play: &str) -> String {
    format!("物品“{id}”没有动作“{play}”")
}
pub const SCRIPT_BROKE: &str = "脚本出错了。";
pub const OUT_OF_MEMORY: &str = "脚本内存不足：最多 4 MB。";
pub fn at_line(line: &str, what: &str) -> String {
    format!("第 {line} 行：{what}")
}
pub const SCRIPT_TOO_LONG: &str = "文件超过 64 KB。";
pub const NO_TRIGGER: &str = "文件没有调用 trigger(名称, 函数)。";
pub fn not_a_boolean(what: &str) -> String {
    format!("触发器的函数必须返回 true 或 false，但它返回了 {what}")
}
pub const STRING_TOO_LONG: &str = "字符串会太长";
pub const TOO_SLOW: &str = "脚本运行太久，每次只有 50 毫秒";
pub const TRIGGER_TWICE: &str = "trigger 在一个文件里只能调用一次";
pub const TRIGGER_LATE: &str = "trigger 只能在读取文件时调用，不能之后再调用";
pub fn too_many_triggers(most: usize) -> String {
    format!("一件物品最多有 {most} 个专属触发器")
}
pub fn trigger_name(longest: usize) -> String {
    format!("触发器的名称需要 1 到 {longest} 个字符")
}
pub fn no_event(event: &str, all: &str) -> String {
    format!("没有事件“{event}”，可用的有 {all}")
}
pub fn too_many_on(most: usize) -> String {
    format!("on 最多可以调用 {most} 次")
}
pub const AFTER_SECONDS: &str = "after 需要一个不小于零的秒数";
pub fn too_many_after(most: usize) -> String {
    format!("after 已经在等待 {most} 次，这是上限")
}
pub fn too_many_orders(most: usize) -> String {
    format!("一次最多可以给物品下达 {most} 条指令")
}
pub const FILL_SHARE: &str = "fill 需要一个 0 到 1 的数字";

// The forms for triggers.
pub fn switch_name(most: usize) -> String {
    format!("“快捷指令”用的名称为 1 到 {most} 个字符。")
}
pub const PICK_AN_APP: &str = "请选择一个应用。";
pub const PICK_A_DAY: &str = "请至少选择一天。";
pub const NO_SUCH_TIME: &str = "没有这个时间。";
pub const NO_SUCH_DATE: &str = "没有这个日期。";
pub const BATTERY_RANGE: &str = "电池电量在 0 到 100% 之间，第一个数要小于第二个数。";
pub const ENDS_BEFORE: &str = "结束早于开始。";

pub const FORM: Comments = Comments {
    above: "用表单制作。如果手动修改，表单就不能再打开这个文件。",
    monday: "从周一开始。",
    midnight: "过了午夜：星期按开始的那天算。",
    dates: "月和日：1231 是 12 月 31 日。",
    moments: "月、日、时、分，如果有年份则放在最前面：12311830 是 12 月 31 日 18:30。",
};

import type { Group } from ".."

export const start: Group = {
  title: "入门",
  pages: [
    {
      slug: "",
      title: "简介",
      lead: "小猫穿戴的一切，以及穿戴它们的每个理由，都可以由你来定。用 JSON 画物品，用 Lua 写事件，再把它们组合起来。",
      blocks: [
        { demo: "coding" },
        "这顶帽子不是应用自带的，它由两个文件组成：`my-cap.json` 是图案，`my-coding.lua` 决定什么时候戴。在代码上方选择另一个应用，小猫就会把帽子摘下来。",
        { h2: "物品和触发器", id: "kinds" },
        "扩展有两种，每种都只是一个文件。",
        {
          list: [
            "物品是小猫穿戴的或放在身边的东西：帽子、围巾、杯子、键盘。它是一个包含图案和颜色的 JSON 文件，里面没有任何可以运行的内容。参见[物品文件](things)。",
            "触发器是一个事件：“代码编辑器在最前面”“到午饭时间了”“电量不足”。它是一小段 Lua 脚本，只要情况属实就回答 `true`。参见[触发器的工作方式](triggers)。",
          ],
        },
        "两者在设置里连接：为物品选择一个或多个触发器，只要其中至少一个是开启的，小猫就会穿上它。一个触发器可以用于多个物品。也可以直接在物品的页面上，给它写[只属于它的触发器](private-triggers)。",
        "触发器不只能给小猫换装。通过 [cat.thing](cat-thing)，它可以改变物品的外观、播放动作，或者显示它有多满。",
        { h2: "小猫怎样穿戴", id: "dressed" },
        "设置里有一个列表“什么时候穿什么”。应用大约每秒从上到下检查一遍，两个条件都满足时就给小猫穿上物品：",
        {
          list: [
            "它的触发器中至少有一个回答 `true`；",
            "列表中排在它上面的物品都没有占用它在小猫身上的位置：头顶、耳朵、脸、脖子、爪子、键盘或键盘旁边。",
          ],
        },
        "所以由顺序决定谁优先。播放音乐时小猫戴着耳机，帽子就要等一等，因为耳机排得更高，而且也占用头顶。",
        "一开始，你自己的物品在最上面，接着是由你挑选的物品，再往下是 AirPods、耳机之类，季节物品排在最后。所以你选的雷锋帽在新年时也会一直戴着。任何一件都可以移动。",
        { h2: "你不需要什么", id: "nothing-to-build" },
        {
          list: [
            "不用构建，也不用重启。用任何编辑器保存文件，应用会在一秒内重新读取。",
            "不用安装包，也不用账号。物品会连同它的触发器存成一个 [.kitty 文件](kitty)，可以发给任何人。",
            "简单的条件完全不用写代码。应用、日期和时间、电池都有[表单](trigger-form)，它会替你写好 Lua。",
          ],
        },
        { h2: "脚本做不到什么", id: "safe" },
        "脚本只能控制小猫。它看不到你的按键、剪贴板、文件、窗口标题和网络。每个脚本都单独运行，每次调用 50 毫秒，内存 4 MB，所以出错时只会停掉它自己。详情见[语言及其限制](library)。",
        { h2: "接下来看什么", id: "next" },
        { cards: ["quick-start", "triggers", "things", "recipes"] },
      ],
    },
    {
      slug: "quick-start",
      title: "快速开始",
      lead: "画一顶帽子，写一个三行的触发器，在自己的小猫身上看看效果。大约需要五分钟。",
      blocks: [
        { h2: "在应用里", id: "in-the-app" },
        {
          steps: [
            { title: "打开设置", blocks: ["右键点击小猫，按“菜单”，再选择“设置…”。从时钟旁边的图标也能打开同一个菜单。"] },
            {
              title: "画一个物品",
              blocks: [
                "打开“我的物品”，按“新建物品”，选择“头”。在头顶上方画点什么：画布旁边那只活的小猫会展示戴上的样子。第一次改动之后，物品会自动保存。",
                "不想画？按“从现成的开始”，换换颜色就行。",
              ],
            },
            {
              title: "写一个触发器",
              blocks: [
                "打开“触发器”，按“新建触发器”，再按“编写代码”。填入下面的内容，然后按“保存”：",
                { example: "coding.lua", file: "my-coding.lua" },
                "两个系统对应用的叫法不同：VS Code 在 macOS 上是 `com.microsoft.VSCode`，在 Windows 上是 `code.exe`。这些页面上的代码对应你正在使用的系统。[system.apps](system-apps) 介绍了怎样查到任何应用的名称。",
              ],
            },
            { title: "把它们组合起来", blocks: ["回到你的物品，点击“添加触发器”，选中“Coding”。"] },
            { title: "试一试", blocks: ["切换到 VS Code，小猫会在一秒内穿上这个物品。切换到别的应用，它就会脱下来。"] },
          ],
        },
        { h2: "用你自己的编辑器", id: "with-files" },
        "用文件也能做到同样的事。应用的文件夹：",
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          steps: [
            { title: "保存图案", blocks: ["把这个放进文件夹 `things`：", { example: "party.json", file: "things/my-party.json" }] },
            { title: "保存触发器", blocks: ["把这个放进文件夹 `triggers`：", { example: "hello.lua", file: "triggers/my-hello.lua" }] },
            {
              title: "连接它们",
              blocks: [
                "现在两者都已经出现在设置里了。在那里为物品选择触发器“Hello”，或者在 `config.json` 里设置：应用已经为物品加了一行，只差触发器。",
                { code: '{ "id": "my-party", "parts": ["top"], "when": ["my-hello"] }', lang: "json", file: "config.json，列表 \"accessories\" 里" },
              ],
            },
          ],
        },
        { note: "小猫还是没穿上？可能是列表中排在上面的东西占了它的位置。物品的页面会写明是什么。更多内容见[疑难解答](troubleshooting)。" },
        { h2: "接下来", id: "next" },
        { cards: ["trigger", "pieces", "animation", "mcp"] },
      ],
    },
    {
      slug: "files",
      title: "文件和文件夹",
      lead: "你的物品和触发器存放在哪里、可以叫什么名字，以及应用什么时候读取它们。",
      blocks: [
        { h2: "文件夹", id: "folder" },
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          code: "com.lixelv.desktop-cat/\n├── config.json          什么时候穿什么，以及所有设置\n├── things/\n│   ├── my-cap.json      一个物品\n│   ├── my-cap.lua       只属于这件物品的触发器\n│   ├── scarf.json       你修改过的自带物品\n│   └── before/          每个物品的上一个版本\n└── triggers/\n    ├── my-coding.lua    一个触发器\n    └── before/          每个触发器的上一个版本",
          lang: "text",
          file: "文件夹",
        },
        { h2: "名称就是 id", id: "names" },
        "文件名去掉扩展名，就是物品或触发器的 id。id 以 `my-` 开头，后面是 1 到 60 个小写拉丁字母、数字和连字符。应用不会碰其他名称的文件。有两个例外，都在 `things` 里：`my-cap.lua` 是[一件物品的触发器](private-triggers)，而 `scarf.json` 这样的文件是[修改过的内置物品](change-builtin)。",
        "脚本通过 id 找到物品：`cat.thing(\"my-cap\")`；`config.json` 通过 id 找到触发器：`\"when\": [\"my-coding\"]`。设置里显示的是另一个名称，写在文件里面，可以用任何语言。",
        { note: "在设置里新建东西时，应用会根据名称生成 id。以后改名称，id 也不会变，这样脚本就不会找不到它。触发器或物品的页面用的是同一个文件，所以两边都可以编辑。" },
        { h2: "改动什么时候生效", id: "reload" },
        "应用大约每秒检查一次文件夹。",
        {
          list: [
            "改过的触发器会重新开始：变量重新变空，它对物品说过的话也会被忘掉。",
            "改过的物品会立即在小猫身上重新绘制。",
            "文件有错误的物品不会消失：小猫会穿着最后一个正确的版本，“我的物品”会显示哪里出了错。",
            "有错误的触发器会停止并处于关闭状态，“触发器”会显示出错的行。",
          ],
        },
        { h2: "以前的版本", id: "before" },
        "在 Claude Code 修改你的文件之前，以及你在设置里删除文件之前，应用会在文件夹 `before` 里保留一份副本，每个 id 一份。设置里的“恢复到上一个版本”和“恢复”可以把它找回来。你在自己的编辑器里做的改动不会存在那里，想要完整的历史请用 git。",
        { h2: "数量和大小", id: "limits" },
        { rows: [["100", "个触发器，每个最大 64 KB"], ["200", "个物品，每个最大 256 KB"]] },
      ],
    },
    {
      slug: "config",
      title: "config.json",
      lead: "所有设置都在一个文件里。它由设置窗口写入，你也可以手动编辑。",
      blocks: [
        {
          code: '{\n  "language": "system",\n  "color": "system",\n  "size": "normal",\n  "accessories": [\n    { "id": "headphones", "parts": ["ears", "top"], "when": ["audio-playing"], "style": "mono" },\n    { "id": "my-cap", "parts": ["top"], "when": ["my-coding", "my-weekend"] },\n    { "id": "none", "parts": ["ears", "top", "face", "paws", "neck", "fire", "desk", "side"], "when": ["always"] }\n  ]\n}',
          lang: "json",
          file: "config.json，有删减",
        },
        "改动会在一秒内生效。如果文件有错误，应用不会覆盖它：小猫会保持最后一个正确版本的穿戴，设置会说明哪里不对。没写的字段使用默认值，应用不认识的字段则是错误。",
        { h2: "accessories", id: "accessories" },
        "列表“什么时候穿什么”，从最重要到最不重要。其中一行是这样的：",
        {
          api: [
            ["id", "string", "物品：[内置物品](builtin-things)之一，或者你自己的"],
            ["parts", "string[]", "它占用的位置。对于你自己的物品，应用会根据物品文件填写"],
            ["when", "string[]", "触发器：[内置的](builtin-triggers)或你自己的。任意一个满足即可。空列表表示从不"],
            ["style?", "string", "它的[外观](looks)之一。不写就是第一个"],
            ["styles?", "object", "针对某些触发器的其他外观：`{ \"new-year\": \"red\" }`"],
          ],
        },
        "`none` 这一行必须存在，而且只有 `always` 一个触发器。它下面的东西都不会穿上，所以很适合放想保留但不想看到的物品。",
        { note: "你新建的物品会自动得到一行，就在列表的最上面，所以它比其他所有物品都优先。它还没有触发器，你只需要填写 `when`。[一件物品的触发器](private-triggers)不写在这里：它们照样有效。" },
        { h2: "其他字段", id: "fields" },
        {
          api: [
            ["language", '"system" | "en" | "ru" | "de" | "es" | "fr" | "ja" | "zh" | "ko"', "应用本身的语言"],
            ["color", "string", "`system`、`black`、`white`、`ginger`、`calico`、`siamese`、`ragdoll` 或 `chinchilla`"],
            ["size", '"small" | "normal" | "large"', "每格 3、4 或 6 点"],
            ["clickThrough", "boolean", "鼠标不会碰到小猫。默认为 `false`"],
            ["autostart", "boolean", "随系统启动。默认为 `true`"],
            ["clipboard", "boolean", "小猫拿着你复制的内容。默认为 `true`"],
            ["hidden", "boolean", "别人在录屏和共享屏幕中看不到小猫。默认为 `false`"],
            ["audio.ignore", "string[]", "声音不算音乐的应用的 id"],
            ["triggersOff", "string[]", "你关闭的触发器"],
            ["outfits", "object[]", "保存的套装：每套有 `name`、`color` 和列表 `accessories`。最多 12 套"],
            ["mcp", "boolean", "[Claude Code](mcp) 是否可以处理你的物品。默认为 `false`"],
          ],
        },
      ],
    },
  ],
}

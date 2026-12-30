import type { Group } from ".."

export const share: Group = {
  title: "分享",
  pages: [
    {
      slug: "kitty",
      title: ".kitty 文件",
      lead: "一个文件里装着物品和它的触发器。发给朋友，朋友的小猫也能穿上。",
      blocks: [
        { h2: "保存", id: "save" },
        "在“我的物品”里打开物品，按“存为文件”。文件会出现在“下载”里，其中包括：",
        {
          list: [
            "物品本身，连同它所有的外观和动作；",
            "[只属于这件物品的触发器](private-triggers)；",
            "为它选择的、你自己的触发器；",
            "通过 [cat.thing](cat-thing) 控制它的、你自己的触发器，不管有没有选中。",
          ],
        },
        "内置触发器不会复制，只写上名称：每个人都有。",
        { h2: "打开", id: "open" },
        "双击文件，把它拖到设置窗口上，或者按“打开文件”。添加任何内容之前，你会先看到图案和全部代码。按下“添加”之前，什么都不会运行。",
        { h2: "名称会怎样", id: "names" },
        "如果你已经有相同 id 的物品或触发器，新的会得到另一个 id，文件里的脚本也会相应修改。你的东西不会被覆盖。",
        "条件“始终”不会随文件一起带来，这样新物品就不会抢走小猫身上现有物品的位置。其他触发器会一起带来。",
        { h2: "限制", id: "limits" },
        { rows: [["2 MB", "一个文件的大小"], ["20", "其中你自己的触发器数量"]] },
        { h2: "安全吗？", id: "safe" },
        "物品只是一张图。触发器只能控制小猫：它没有办法接触你的按键、文件或网络。参见[语言及其限制](library#privacy)。",
        { note: "如果你的物品和某个应用有关，也请考虑使用另一个系统的人：macOS 上的 `com.spotify.client` 在 Windows 上是 `spotify.exe`。两个都问，用 `or` 连接。" },
      ],
    },
    {
      slug: "mcp",
      title: "Claude Code",
      lead: "LittleKitty 也是一个 MCP 服务器，所以 Claude Code 可以画物品、查看效果，并在你的小猫身上试穿。",
      blocks: [
        { h2: "连接", id: "connect" },
        {
          steps: [
            { title: "允许", blocks: ["在设置里打开“高级”，启用“允许它画物品和写触发器”。默认是关闭的。"] },
            { title: "添加服务器", blocks: ["从同一个地方复制命令，在终端里运行（Windows 上用 PowerShell）。如果应用在安装程序放置的位置，命令是：", { mac: 'claude mcp add --scope user littlekitty -- "/Applications/LittleKitty.app/Contents/MacOS/LittleKitty" mcp', windows: 'claude mcp add --scope user littlekitty -- "$env:LOCALAPPDATA\\LittleKitty\\LittleKitty.exe" mcp', lang: "bash" }] },
            { title: "提个要求", blocks: ["“给我的小猫画一顶巫师帽，上面有会闪的星星，过了午夜就戴上。”"] },
          ],
        },
        "应用必须在运行：服务器会把一切转交给它。",
        { h2: "工具", id: "tools" },
        {
          rows: [
            ["guide", "物品的格式和 Lua API，供模型首先阅读"],
            ["list", "你的物品和触发器、它们有什么问题，以及哪些内置物品可以修改"],
            ["read", "一个文件"],
            ["save_thing", "检查物品并保存"],
            ["save_trigger", "检查触发器，用虚构的数据运行它，然后保存：可以给任何物品用，也可以[只给一件](private-triggers)"],
            ["preview", "物品穿在小猫身上的图片：任何姿势、外观或颜色，也可以逐帧查看"],
            ["try_on", "在你的小猫身上试穿 30 秒"],
            ["delete", "删除物品或触发器，或者把内置物品恢复原样"],
          ],
        },
        "效果好的关键是 `preview`：模型能看到自己画的东西并加以修正。",
        { h2: "它能接触什么", id: "reach" },
        {
          list: [
            "只有你自己的物品和触发器，以及已经解锁的[简单内置物品](change-builtin)。它不会改动设置。",
            "它不会知道你的按键、剪贴板、打开的应用或电脑的状态。",
            "在它修改或删除文件之前，应用会保留上一个版本。“恢复”可以把它找回来。",
            "它通过一个只有你的用户才能打开的本地套接字工作。不会打开任何端口，开关关闭时连套接字也没有。",
          ],
        },
        { h2: "其他程序", id: "others" },
        "服务器通过 stdin 和 stdout 使用 MCP，所以支持 MCP 的其他程序应该也能使用。命令是同一个路径，后面加上 `mcp`。目前还没有人在其他程序里试过。",
      ],
    },
  ],
}

import type { Group } from ".."

export const start: Group = {
  title: "시작하기",
  pages: [
    {
      slug: "",
      title: "소개",
      lead: "고양이가 입는 모든 것도, 그것을 입는 모든 이유도 직접 만들 수 있어요. JSON으로 아이템을 그리고, Lua로 이벤트를 쓰고, 둘을 이어 보세요.",
      blocks: [
        { demo: "coding" },
        "이 모자는 앱에 들어 있는 것이 아니에요. 파일 두 개로 되어 있어요. `my-cap.json`은 그림이고, `my-coding.lua`는 언제 쓸지 정해요. 코드 위에서 다른 앱을 고르면 고양이가 모자를 벗어요.",
        { h2: "아이템과 트리거", id: "kinds" },
        "확장에는 두 가지가 있고, 각각 파일 하나예요.",
        {
          list: [
            "아이템은 고양이가 입거나 옆에 두는 것이에요. 모자, 목도리, 머그잔, 키보드 같은 것이죠. 그림과 색이 담긴 JSON 파일이고, 실행될 수 있는 것은 아무것도 없어요. [아이템 파일](things)을 보세요.",
            "트리거는 이벤트예요. ‘코드 편집기가 맨 앞에 있다’, ‘점심시간이다’, ‘배터리가 부족하다’처럼요. 그런 동안 `true`라고 답하는 작은 Lua 스크립트예요. [트리거의 원리](triggers)를 보세요.",
          ],
        },
        "둘은 설정에서 이어요. 아이템에 트리거를 하나 이상 고르면, 그중 하나라도 켜져 있는 동안 고양이가 그것을 입어요. 트리거 하나를 여러 아이템에 쓸 수 있어요. 아이템 페이지에서 [그 아이템 전용 트리거](private-triggers)를 바로 만들 수도 있어요.",
        "트리거는 고양이에게 옷을 입히는 것 말고도 할 수 있는 일이 있어요. [cat.thing](cat-thing)으로 아이템의 모양을 바꾸고, 움직임을 재생하고, 얼마나 찼는지 보여 줘요.",
        { h2: "고양이가 옷을 입는 방법", id: "dressed" },
        "설정에 ‘언제 무엇을 입을지’라는 목록이 있어요. 앱은 1초에 한 번쯤 이 목록을 위에서 아래로 훑고, 두 가지가 모두 맞으면 아이템을 입혀요.",
        {
          list: [
            "트리거 가운데 적어도 하나가 `true`라고 답해요.",
            "목록에서 더 위에 있는 것이 고양이의 같은 자리를 아직 차지하지 않았어요. 자리는 머리, 귀, 얼굴, 목, 앞발, 키보드, 그 옆이에요.",
          ],
        },
        "그러니까 순서가 누가 이길지 정해요. 음악이 나오는 동안 고양이는 헤드폰을 쓰고 모자는 기다려요. 헤드폰이 더 위에 있고 머리 자리도 차지하기 때문이에요.",
        "처음에는 내가 만든 아이템이 맨 위에 있고, 다음은 직접 고르는 것, 그 아래는 AirPods와 헤드폰 같은 것, 마지막이 계절 아이템이에요. 그래서 고른 우샨카는 새해에도 그대로 쓰고 있어요. 무엇이든 옮길 수 있어요.",
        { h2: "필요 없는 것", id: "nothing-to-build" },
        {
          list: [
            "빌드도 재시작도 필요 없어요. 아무 편집기에서나 파일을 저장하면 앱이 1초 안에 다시 읽어요.",
            "패키지도 계정도 필요 없어요. 아이템은 트리거와 함께 [.kitty 파일](kitty) 하나로 저장되고, 누구에게나 보낼 수 있어요.",
            "간단한 조건에는 코드도 필요 없어요. 앱, 날짜와 시간, 배터리에는 [양식](trigger-form)이 있어서 Lua를 대신 써 줘요.",
          ],
        },
        { h2: "스크립트가 할 수 없는 것", id: "safe" },
        "스크립트는 고양이만 조종해요. 키 입력, 클립보드, 파일, 창 제목, 네트워크는 보지 못해요. 스크립트마다 따로 돌아가고, 호출 한 번에 50ms, 메모리는 4MB까지라서, 실수가 있어도 그 스크립트만 멈춰요. 자세한 내용은 [언어와 그 한계](library)에 있어요.",
        { h2: "다음으로 볼 것", id: "next" },
        { cards: ["quick-start", "triggers", "things", "recipes"] },
      ],
    },
    {
      slug: "quick-start",
      title: "빠른 시작",
      lead: "모자를 그리고 세 줄짜리 트리거를 써서 내 고양이에게서 확인해 보세요. 5분쯤 걸려요.",
      blocks: [
        { h2: "앱에서", id: "in-the-app" },
        {
          steps: [
            { title: "설정 열기", blocks: ["고양이를 오른쪽 클릭하고 ‘메뉴’를 누른 다음 ‘설정…’을 고르세요. 시계 옆의 아이콘에서도 같은 메뉴가 열려요."] },
            {
              title: "아이템 그리기",
              blocks: [
                "‘내 아이템’을 열고 ‘새 아이템’을 누른 다음 ‘머리’를 고르세요. 머리 위에 무언가를 그려 보세요. 캔버스 옆의 살아 있는 고양이가 어떻게 어울리는지 보여 줘요. 처음 바꾼 뒤부터 아이템은 저절로 저장돼요.",
                "그릴 기분이 아닌가요? ‘만들어진 것에서’를 누르고 색만 바꿔 보세요.",
              ],
            },
            {
              title: "트리거 쓰기",
              blocks: [
                "‘트리거’를 열고 ‘새 트리거’, 이어서 ‘코드 쓰기’를 누르세요. 이것을 넣고 ‘저장’을 누르세요.",
                { example: "coding.lua", file: "my-coding.lua" },
                "두 시스템은 앱을 다르게 불러요. VS Code는 macOS에서 `com.microsoft.VSCode`, Windows에서 `code.exe`예요. 이 문서의 코드는 지금 쓰고 있는 시스템에 맞춰져 있어요. 앱의 이름을 알아내는 방법은 [system.apps](system-apps)에 있어요.",
              ],
            },
            { title: "둘을 잇기", blocks: ["아이템으로 돌아가 ‘트리거 추가’를 클릭하고 ‘Coding’을 고르세요."] },
            { title: "해 보기", blocks: ["VS Code로 바꾸면 1초 안에 고양이가 아이템을 입어요. 다른 앱으로 바꾸면 벗어요."] },
          ],
        },
        { h2: "내 편집기로", id: "with-files" },
        "파일로도 똑같이 할 수 있어요. 앱의 폴더예요.",
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          steps: [
            { title: "그림 저장하기", blocks: ["이것을 `things` 폴더에 넣으세요.", { example: "party.json", file: "things/my-party.json" }] },
            { title: "트리거 저장하기", blocks: ["이것은 `triggers` 폴더에 넣으세요.", { example: "hello.lua", file: "triggers/my-hello.lua" }] },
            {
              title: "잇기",
              blocks: [
                "이제 둘 다 설정에 나타났을 거예요. 거기서 아이템에 트리거 ‘Hello’를 고르거나 `config.json`에서 하세요. 앱이 아이템의 줄을 이미 넣어 두었으니 트리거만 있으면 돼요.",
                { code: '{ "id": "my-party", "parts": ["top"], "when": ["my-hello"] }', lang: "json", file: "config.json, 목록 \"accessories\" 안" },
              ],
            },
          ],
        },
        { note: "고양이가 아직도 입지 않나요? 목록에서 더 위에 있는 것이 자리를 차지했을 수 있어요. 무엇인지는 아이템 페이지에 나와요. 더 자세한 내용은 [문제 해결](troubleshooting)에 있어요." },
        { h2: "이제 무엇을 할까요", id: "next" },
        { cards: ["trigger", "pieces", "animation", "mcp"] },
      ],
    },
    {
      slug: "files",
      title: "파일과 폴더",
      lead: "내 아이템과 트리거가 어디에 있고, 이름을 어떻게 지을 수 있고, 앱이 언제 읽는지 알려 줘요.",
      blocks: [
        { h2: "폴더", id: "folder" },
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          code: "com.lixelv.desktop-cat/\n├── config.json          언제 무엇을 입을지와 모든 설정\n├── things/\n│   ├── my-cap.json      아이템\n│   ├── my-cap.lua       이 아이템 전용 트리거\n│   ├── scarf.json       내가 바꾼 앱의 아이템\n│   └── before/          각 아이템의 이전 버전\n└── triggers/\n    ├── my-coding.lua    트리거\n    └── before/          각 트리거의 이전 버전",
          lang: "text",
          file: "폴더",
        },
        { h2: "이름이 곧 id", id: "names" },
        "확장자를 뺀 파일 이름이 아이템이나 트리거의 id예요. id는 `my-`로 시작하고, 그 뒤에 라틴 소문자, 숫자, 하이픈이 1~60자 와요. 이름이 다른 파일은 건드리지 않아요. 예외가 두 가지 있고, 둘 다 `things`에 있어요. `my-cap.lua`에는 [아이템 전용 트리거](private-triggers)가 있고, `scarf.json` 같은 파일은 [바꾼 기본 아이템](change-builtin)이에요.",
        "스크립트는 id로 아이템을 찾고, `cat.thing(\"my-cap\")`, `config.json`은 id로 트리거를 찾아요, `\"when\": [\"my-coding\"]`. 설정에 보이는 것은 파일 안에 있는 다른 이름이고, 어떤 언어로든 쓸 수 있어요.",
        { note: "설정에서 무언가를 만들면 앱이 이름에서 id를 만들어요. 나중에 이름을 바꿔도 id는 그대로라서 스크립트가 잃어버리지 않아요. 트리거나 아이템의 페이지는 같은 파일을 쓰니 양쪽 어디서든 작업할 수 있어요." },
        { h2: "바꾼 것이 보이는 때", id: "reload" },
        "앱은 1초에 한 번쯤 폴더를 봐요.",
        {
          list: [
            "바뀐 트리거는 처음부터 다시 시작해요. 변수는 다시 비고, 아이템에 했던 말은 잊혀요.",
            "바뀐 아이템은 고양이 위에서 바로 다시 그려져요.",
            "파일에 실수가 있어도 아이템은 사라지지 않아요. 고양이는 마지막으로 올바른 버전을 입고, 무엇이 잘못됐는지는 ‘내 아이템’에 나와요.",
            "실수가 있는 트리거는 멈추고 꺼지며, ‘트리거’에 그 줄이 나와요.",
          ],
        },
        { h2: "이전 버전", id: "before" },
        "Claude Code가 내 파일을 바꾸기 전과 설정에서 파일을 지우기 전에, 앱은 `before` 폴더에 id마다 하나씩 사본을 남겨요. 설정의 ‘이전 버전으로 되돌리기’와 ‘복원’으로 되살릴 수 있어요. 내 편집기에서 바꾼 것은 거기에 남지 않으니, 전체 기록이 필요하면 git을 쓰세요.",
        { h2: "개수와 크기", id: "limits" },
        { rows: [["100", "개의 트리거, 하나에 64KB까지"], ["200", "개의 아이템, 하나에 256KB까지"]] },
      ],
    },
    {
      slug: "config",
      title: "config.json",
      lead: "모든 설정이 파일 하나에 있어요. 설정 창이 쓰는 파일이고, 직접 고칠 수도 있어요.",
      blocks: [
        {
          code: '{\n  "language": "system",\n  "color": "system",\n  "size": "normal",\n  "accessories": [\n    { "id": "headphones", "parts": ["ears", "top"], "when": ["audio-playing"], "style": "mono" },\n    { "id": "my-cap", "parts": ["top"], "when": ["my-coding", "my-weekend"] },\n    { "id": "none", "parts": ["ears", "top", "face", "paws", "neck", "fire", "desk", "side"], "when": ["always"] }\n  ]\n}',
          lang: "json",
          file: "config.json, 줄인 것",
        },
        "고친 내용은 1초 안에 반영돼요. 파일에 실수가 있으면 앱은 덮어쓰지 않아요. 고양이는 마지막으로 올바른 버전대로 입고 있고, 무엇이 잘못됐는지는 설정에 나와요. 빠뜨린 것은 기본값이 되고, 앱이 모르는 항목은 실수로 봐요.",
        { h2: "accessories", id: "accessories" },
        "‘언제 무엇을 입을지’ 목록이에요. 가장 중요한 것부터 차례로 있어요. 한 줄은 이래요.",
        {
          api: [
            ["id", "string", "아이템: [기본 아이템](builtin-things) 가운데 하나 또는 내 아이템"],
            ["parts", "string[]", "차지하는 자리. 내 아이템이면 앱이 아이템 파일을 보고 채워요"],
            ["when", "string[]", "트리거: [기본 트리거](builtin-triggers) 또는 내 트리거. 하나만 맞아도 돼요. 빈 목록은 절대 입지 않는다는 뜻이에요"],
            ["style?", "string", "[모양](looks) 가운데 하나. 없으면 첫 번째 모양"],
            ["styles?", "object", "몇몇 트리거일 때의 다른 모양: `{ \"new-year\": \"red\" }`"],
          ],
        },
        "`none` 줄은 꼭 있어야 하고, 트리거는 `always` 하나뿐이에요. 그 아래에 있는 것은 입지 않으니, 남겨 두고 싶지만 보고 싶지는 않은 것을 두기 좋아요.",
        { note: "새로 만든 아이템의 줄은 맨 위에 저절로 생겨서 다른 모든 것보다 먼저예요. 아직 트리거가 없으니 `when`만 채우면 돼요. [아이템 전용 트리거](private-triggers)는 여기에 적지 않아요. 적지 않아도 작동해요." },
        { h2: "다른 항목", id: "fields" },
        {
          api: [
            ["language", '"system" | "en" | "ru" | "de" | "es" | "fr" | "ja" | "zh" | "ko"', "앱의 언어"],
            ["color", "string", "`system`, `black`, `white`, `ginger`, `calico`, `siamese`, `ragdoll`, `chinchilla` 가운데 하나"],
            ["size", '"small" | "normal" | "large"', "한 칸에 3, 4, 6포인트"],
            ["clickThrough", "boolean", "마우스가 고양이를 알아채지 못해요. 기본값은 `false`"],
            ["autostart", "boolean", "시스템과 함께 시작해요. 기본값은 `true`"],
            ["clipboard", "boolean", "복사한 것을 고양이가 들고 있어요. 기본값은 `true`"],
            ["hidden", "boolean", "녹화와 화면 공유에서 다른 사람에게 고양이가 보이지 않아요. 기본값은 `false`"],
            ["audio.ignore", "string[]", "소리를 음악으로 치지 않을 앱의 id"],
            ["triggersOff", "string[]", "꺼 둔 내 트리거"],
            ["outfits", "object[]", "저장한 코디: 각각 `name`, `color`, 목록 `accessories`가 있어요. 12개까지"],
            ["mcp", "boolean", "[Claude Code](mcp)가 내 아이템을 다뤄도 되는지. 기본값은 `false`"],
          ],
        },
      ],
    },
  ],
}

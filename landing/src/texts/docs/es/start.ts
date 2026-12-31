import type { Group } from ".."

export const start: Group = {
  title: "Primeros pasos",
  pages: [
    {
      slug: "",
      title: "Introducción",
      lead: "Todo lo que lleva el gato, y cada motivo para llevarlo, puede ser tuyo. Dibuja objetos en JSON, escribe eventos en Lua y júntalos.",
      blocks: [
        { demo: "coding" },
        "Esta gorra no es parte de la app. Son dos archivos: `my-cap.json` es el dibujo y `my-coding.lua` dice cuándo ponérsela. Elige otra app encima del código y el gato se quita la gorra.",
        { h2: "Objetos y activadores", id: "kinds" },
        "Hay dos tipos de extensiones, y cada una es un solo archivo.",
        {
          list: [
            "Un objeto es lo que el gato lleva puesto o tiene al lado: un gorro, una bufanda, una taza, un teclado. Es un archivo JSON con dibujos y colores, y no hay nada en él que se pueda ejecutar. Mira [el archivo de un objeto](things).",
            "Un activador es un evento: «el editor de código está delante», «es la hora de comer», «queda poca batería». Es un pequeño script de Lua que responde `true` mientras sea así. Mira [cómo funcionan los activadores](triggers).",
          ],
        },
        "Se conectan en los ajustes: elige uno o varios activadores para un objeto, y el gato lo llevará mientras al menos uno de ellos esté encendido. Un activador puede servir para varios objetos. O dale a un objeto [activadores propios](private-triggers), en su misma página.",
        "Un activador puede hacer más que vestir al gato. Con [cat.thing](cat-thing) cambia el aspecto de un objeto, reproduce un movimiento o muestra lo lleno que está.",
        { h2: "Cómo se viste el gato", id: "dressed" },
        "En los ajustes hay una lista, «Qué ponerse y cuándo». Más o menos una vez por segundo la app la recorre de arriba abajo y le pone un objeto si se cumplen las dos cosas:",
        {
          list: [
            "al menos uno de sus activadores responde `true`;",
            "nada que esté más arriba en la lista ha ocupado ya su sitio en el gato: la cabeza, las orejas, la cara, el cuello, las patas, el teclado o el sitio de al lado.",
          ],
        },
        "Así que el orden decide quién gana. Mientras suena música, el gato lleva los auriculares y el gorro espera, porque los auriculares están más arriba y también ocupan la cabeza.",
        "De entrada, tus propios objetos están arriba, luego vienen los que eliges tú, debajo los AirPods, los auriculares y similares, y al final los de temporada. Así, la ushanka que has elegido se queda puesta también en Año Nuevo. Puedes mover cualquiera.",
        { h2: "Lo que no necesitas", id: "nothing-to-build" },
        {
          list: [
            "Ni compilar ni reiniciar. Guarda el archivo en cualquier editor y la app lo volverá a leer en menos de un segundo.",
            "Ni paquetes ni cuentas. Un objeto se guarda con sus activadores en un solo [archivo .kitty](kitty), y puedes enviárselo a cualquiera.",
            "Ni una línea de código para las condiciones sencillas. Hay [un formulario](trigger-form) para apps, para la fecha y la hora y para la batería, y escribe el Lua por ti.",
          ],
        },
        { h2: "Lo que un script no puede hacer", id: "safe" },
        "Los scripts solo controlan al gato. No ven tus teclas, el portapapeles, los archivos, los títulos de las ventanas ni la red. Cada uno se ejecuta aparte de los demás, con 50 ms por llamada y 4 MB de memoria, así que un error solo lo detiene a él. Los detalles están en [El lenguaje y sus límites](library).",
        { h2: "Por dónde seguir", id: "next" },
        { cards: ["quick-start", "triggers", "things", "recipes"] },
      ],
    },
    {
      slug: "quick-start",
      title: "Inicio rápido",
      lead: "Dibuja un gorro, escribe un activador de tres líneas y míralo en tu propio gato. Se tarda unos cinco minutos.",
      blocks: [
        { h2: "En la app", id: "in-the-app" },
        {
          steps: [
            { title: "Abre los ajustes", blocks: ["Haz clic derecho en el gato, pulsa «Menú» y elige «Ajustes…». El mismo menú se abre desde el icono junto al reloj."] },
            {
              title: "Dibuja un objeto",
              blocks: [
                "Abre «Mis objetos», pulsa «Nuevo objeto» y elige «Cabeza». Dibuja algo encima de la cabeza: el gato vivo junto al lienzo muestra cómo le queda. El objeto se guarda solo después del primer cambio.",
                "¿No te apetece dibujar? Pulsa «A partir de uno hecho» y cámbiale los colores.",
              ],
            },
            {
              title: "Escribe un activador",
              blocks: [
                "Abre «Activadores», pulsa «Nuevo activador» y luego «Escribir código». Pega esto y pulsa «Guardar»:",
                { example: "coding.lua", file: "my-coding.lua" },
                "Los dos sistemas llaman a las apps de forma distinta: VS Code es `com.microsoft.VSCode` en macOS y `code.exe` en Windows. El código de estas páginas es para el sistema que estás usando. [system.apps](system-apps) explica cómo averiguar el nombre de cualquier app.",
              ],
            },
            { title: "Júntalos", blocks: ["Vuelve a tu objeto, haz clic en «Añadir un activador» y elige «Coding»."] },
            { title: "Pruébalo", blocks: ["Cambia a VS Code y en menos de un segundo el gato se pondrá el objeto. Cambia a otra app y se lo quitará."] },
          ],
        },
        { h2: "Con tu propio editor", id: "with-files" },
        "Lo mismo, con archivos. La carpeta de la app:",
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          steps: [
            { title: "Guarda el dibujo", blocks: ["Pon esto en la carpeta `things`:", { example: "party.json", file: "things/my-party.json" }] },
            { title: "Guarda el activador", blocks: ["Y esto en la carpeta `triggers`:", { example: "hello.lua", file: "triggers/my-hello.lua" }] },
            {
              title: "Conéctalos",
              blocks: [
                "Los dos ya han aparecido en los ajustes. Elige allí el activador «Hello» para el objeto, o hazlo en `config.json`: la app ya ha añadido una línea para el objeto, y solo le falta el activador.",
                { code: '{ "id": "my-party", "parts": ["top"], "when": ["my-hello"] }', lang: "json", file: "config.json, en la lista \"accessories\"" },
              ],
            },
          ],
        },
        { note: "¿El gato sigue sin llevarlo? Quizá algo de más arriba en la lista ha ocupado su sitio. La página del objeto dice qué. Más sobre esto en [Solución de problemas](troubleshooting)." },
        { h2: "Y ahora qué", id: "next" },
        { cards: ["trigger", "pieces", "animation", "mcp"] },
      ],
    },
    {
      slug: "files",
      title: "Archivos y carpetas",
      lead: "Dónde se guardan tus objetos y activadores, cómo se pueden llamar y cuándo los lee la app.",
      blocks: [
        { h2: "La carpeta", id: "folder" },
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          code: "com.lixelv.desktop-cat/\n├── config.json          qué ponerse y cuándo, y todos los ajustes\n├── things/\n│   ├── my-cap.json      un objeto\n│   ├── my-cap.lua       los activadores solo de este objeto\n│   ├── scarf.json       un objeto de la app que has cambiado\n│   └── before/          la versión anterior de cada objeto\n└── triggers/\n    ├── my-coding.lua    un activador\n    └── before/          la versión anterior de cada activador",
          lang: "text",
          file: "La carpeta",
        },
        { h2: "Los nombres son ids", id: "names" },
        "El nombre de un archivo sin su extensión es el id del objeto o del activador. Un id empieza por `my-` y después tiene de 1 a 60 letras latinas minúsculas, cifras y guiones. Los archivos con otros nombres no se tocan. Hay dos excepciones, las dos en `things`: `my-cap.lua` tiene los [activadores de un objeto](private-triggers), y un archivo como `scarf.json` es un [objeto incluido que has cambiado](change-builtin).",
        "Por el id, un script encuentra un objeto, `cat.thing(\"my-cap\")`, y `config.json` encuentra un activador, `\"when\": [\"my-coding\"]`. Lo que muestran los ajustes es otro nombre, el que está dentro del archivo, y puede estar en cualquier idioma.",
        { note: "Cuando creas algo en los ajustes, la app saca el id del nombre. No cambia aunque luego cambies el nombre, para que los scripts no lo pierdan. La página de un activador o de un objeto usa el mismo archivo, así que puedes trabajar en los dos sitios." },
        { h2: "Cuándo se ve un cambio", id: "reload" },
        "La app mira las carpetas más o menos una vez por segundo.",
        {
          list: [
            "Un activador modificado empieza de nuevo: sus variables vuelven a estar vacías, y lo que dijo a los objetos se olvida.",
            "Un objeto modificado se vuelve a dibujar en el gato al momento.",
            "Un objeto con un error en el archivo no desaparece: el gato lleva la última versión buena, y «Mis objetos» muestra qué está mal.",
            "Un activador con un error se detiene y queda apagado, y «Activadores» muestra la línea.",
          ],
        },
        { h2: "Versiones anteriores", id: "before" },
        "Antes de que Claude Code cambie uno de tus archivos, y antes de que borres uno en los ajustes, la app guarda una copia en la carpeta `before`, una por cada id. «Volver a la versión anterior» y «Restaurar» en los ajustes la recuperan. Lo que cambias en tu propio editor no se guarda ahí, así que usa git si quieres todo el historial.",
        { h2: "Cuántos y de qué tamaño", id: "limits" },
        { rows: [["100", "activadores, de hasta 64 KB cada uno"], ["200", "objetos, de hasta 256 KB cada uno"]] },
      ],
    },
    {
      slug: "config",
      title: "config.json",
      lead: "Todos los ajustes en un solo archivo. Lo escribe la ventana de ajustes, y también puedes editarlo a mano.",
      blocks: [
        {
          code: '{\n  "language": "system",\n  "color": "system",\n  "size": "normal",\n  "accessories": [\n    { "id": "headphones", "parts": ["ears", "top"], "when": ["audio-playing"], "style": "mono" },\n    { "id": "my-cap", "parts": ["top"], "when": ["my-coding", "my-weekend"] },\n    { "id": "none", "parts": ["ears", "top", "face", "paws", "neck", "fire", "desk", "side"], "when": ["always"] }\n  ]\n}',
          lang: "json",
          file: "config.json, abreviado",
        },
        "Un cambio se ve en menos de un segundo. Si hay un error en el archivo, la app no lo sobrescribe: el gato sigue vestido según la última versión buena, y los ajustes dicen qué está mal. Lo que omitas tendrá su valor por defecto, y un campo que la app no conoce es un error.",
        { h2: "accessories", id: "accessories" },
        "La lista «Qué ponerse y cuándo», de lo más importante a lo menos. Una línea de ella:",
        {
          api: [
            ["id", "string", "un objeto: uno de los [incluidos](builtin-things) o uno tuyo"],
            ["parts", "string[]", "los sitios que ocupa. Para tus objetos, la app los rellena a partir del archivo del objeto"],
            ["when", "string[]", "activadores: [incluidos](builtin-triggers) o tuyos. Basta con uno cualquiera. Una lista vacía significa nunca"],
            ["style?", "string", "el aspecto que tiene, uno de sus [aspectos](looks). Si falta, el primero"],
            ["styles?", "object", "otros aspectos para algunos de los activadores: `{ \"new-year\": \"red\" }`"],
          ],
        },
        "La línea `none` tiene que estar, con `always` como único activador. Nada de lo que hay debajo se lleva puesto, así que es un buen sitio para lo que quieres conservar pero no ver.",
        { note: "Un objeto nuevo tuyo recibe su línea solo, arriba del todo, así que gana a los demás. Todavía no tiene activadores: solo te queda rellenar `when`. Los [activadores de un objeto](private-triggers) no se ponen aquí: funcionan igualmente." },
        { h2: "Los demás campos", id: "fields" },
        {
          api: [
            ["language", '"system" | "en" | "ru" | "de" | "es" | "fr" | "ja" | "zh" | "ko"', "el de la propia app"],
            ["color", "string", "`system`, `black`, `white`, `ginger`, `calico`, `siamese`, `ragdoll` o `chinchilla`"],
            ["size", '"small" | "normal" | "large"', "3, 4 o 6 puntos por casilla"],
            ["clickThrough", "boolean", "el ratón no nota al gato. Por defecto, `false`"],
            ["autostart", "boolean", "iniciarse con el sistema. Por defecto, `true`"],
            ["clipboard", "boolean", "el gato sujeta lo que has copiado. Por defecto, `true`"],
            ["hidden", "boolean", "nadie más ve al gato en grabaciones ni en pantallas compartidas. Por defecto, `false`"],
            ["audio.ignore", "string[]", "ids de las apps cuyo sonido no es música"],
            ["triggersOff", "string[]", "tus activadores que están apagados"],
            ["outfits", "object[]", "conjuntos guardados: cada uno con un `name`, un `color` y una lista `accessories`. Hasta 12"],
            ["mcp", "boolean", "si [Claude Code](mcp) puede trabajar con tus objetos. Por defecto, `false`"],
          ],
        },
      ],
    },
  ],
}

import type { Group } from ".."

export const share: Group = {
  title: "Compartir",
  pages: [
    {
      slug: "kitty",
      title: "Archivos .kitty",
      lead: "Un archivo con un objeto y sus activadores. Envíaselo a alguien y su gato también podrá llevarlo.",
      blocks: [
        { h2: "Guardar", id: "save" },
        "Abre el objeto en «Mis objetos» y pulsa «Guardar como archivo». El archivo aparece en Descargas. Dentro van:",
        {
          list: [
            "el propio objeto, con todos sus aspectos y movimientos;",
            "los [activadores solo de este objeto](private-triggers);",
            "los activadores tuyos elegidos para él;",
            "los activadores tuyos que lo controlan con [cat.thing](cat-thing), elegidos o no.",
          ],
        },
        "Los activadores incluidos no se copian, solo se nombran: todo el mundo los tiene.",
        { h2: "Abrir", id: "open" },
        "Haz doble clic en el archivo, suéltalo en la ventana de ajustes o pulsa «Abrir un archivo». Antes de que se añada nada, ves el dibujo y todo el código. No se ejecuta nada hasta que pulses «Añadir».",
        { h2: "Qué pasa con los nombres", id: "names" },
        "Si ya tienes un objeto o un activador con el mismo id, el nuevo recibe otro, y los scripts del archivo se cambian para que coincidan. No se sobrescribe nada tuyo.",
        "La condición «Siempre» no viene con el archivo, para que un objeto nuevo no ocupe el sitio de lo que el gato lleva puesto. Los demás activadores sí vienen.",
        { h2: "Límites", id: "limits" },
        { rows: [["2 MB", "por archivo"], ["20", "activadores propios dentro"]] },
        { h2: "¿Es seguro?", id: "safe" },
        "Un objeto es solo un dibujo. Un activador solo controla al gato: no tiene forma de llegar a tus teclas, a tus archivos ni a la red. Mira [El lenguaje y sus límites](library#privacy).",
        { note: "Si tu objeto depende de una app, piensa en quienes tienen el otro sistema: `com.spotify.client` en macOS es `spotify.exe` en Windows. Pregunta por las dos y únelas con `or`." },
      ],
    },
    {
      slug: "mcp",
      title: "Claude Code",
      lead: "LittleKitty también es un servidor MCP, así que Claude Code puede dibujar un objeto, mirarlo y probárselo a tu gato.",
      blocks: [
        { h2: "Conectar", id: "connect" },
        {
          steps: [
            { title: "Permítelo", blocks: ["En los ajustes abre «Avanzado» y activa «Dejar que dibuje objetos y escriba activadores». Por defecto está apagado."] },
            { title: "Añade el servidor", blocks: ["Copia el comando de ese mismo sitio y ejecútalo en un terminal, en Windows en PowerShell. Si la app está donde la deja el instalador, el comando es:", { mac: 'claude mcp add --scope user littlekitty -- "/Applications/LittleKitty.app/Contents/MacOS/LittleKitty" mcp', windows: 'claude mcp add --scope user littlekitty -- "$env:LOCALAPPDATA\\LittleKitty\\LittleKitty.exe" mcp', lang: "bash" }] },
            { title: "Pide algo", blocks: ["«Dibújale a mi gato un sombrero de mago con estrellas que brillen, y que lo lleve después de medianoche.»"] },
          ],
        },
        "La app tiene que estar en marcha: el servidor se lo pasa todo a ella.",
        { h2: "Herramientas", id: "tools" },
        {
          rows: [
            ["guide", "el formato de los objetos y la API de Lua, lo primero que lee el modelo"],
            ["list", "tus objetos y activadores, qué tienen mal y qué objetos incluidos se pueden cambiar"],
            ["read", "un archivo"],
            ["save_thing", "comprueba un objeto y lo guarda"],
            ["save_trigger", "comprueba un activador, lo ejecuta con datos inventados y lo guarda: para cualquier objeto o [solo para uno](private-triggers)"],
            ["preview", "una imagen del objeto en gatos: en cualquier postura, aspecto o color, también por fotogramas"],
            ["try_on", "se lo pone a tu gato durante 30 segundos"],
            ["delete", "elimina un objeto o un activador, o deja un objeto incluido como venía"],
          ],
        },
        "`preview` es lo que hace que funcione bien: el modelo ve lo que ha dibujado y lo corrige.",
        { h2: "A qué tiene acceso", id: "reach" },
        {
          list: [
            "Solo tus propios objetos y activadores y los [objetos incluidos sencillos](change-builtin) que ya están abiertos. No cambia los ajustes.",
            "No se entera de nada de tus teclas, el portapapeles, las apps abiertas ni el estado del ordenador.",
            "Antes de que cambie o borre un archivo, la app guarda la versión anterior. «Restaurar» la recupera.",
            "Funciona a través de un socket local que solo tu usuario puede abrir. No se abre ningún puerto, y con el interruptor apagado tampoco hay socket.",
          ],
        },
        { h2: "Otros programas", id: "others" },
        "El servidor habla MCP por stdin y stdout, así que otros programas compatibles también deberían poder usarlo. El comando es la misma ruta con la palabra `mcp` detrás. Nadie lo ha probado todavía con otros programas.",
      ],
    },
  ],
}

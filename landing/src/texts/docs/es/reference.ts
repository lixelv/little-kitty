import type { Group } from ".."

export const reference: Group = {
  title: "Referencia",
  pages: [
    {
      slug: "builtin-things",
      title: "Objetos incluidos",
      lead: "Lo que trae la app: los ids para los scripts y `config.json`, y los aspectos que tiene cada objeto.",
      blocks: [
        { h2: "Uso", id: "usage" },
        "Usa el id en [cat.thing](cat-thing) y en la lista `accessories` de [config.json](config).",
        { code: 'cat.thing("headphones"):look("retro")\ncat.thing("santa-hat"):worn()', lang: "lua" },
        { h2: "Todos los objetos", id: "all" },
        { show: "things" },
        { h2: "Conviene saber", id: "notes" },
        {
          list: [
            "Un objeto que aún no has abierto tecleando no se lleva puesto, y un aspecto que no está abierto se dibuja como el primero.",
            "Los que empiezan por `fire-` son lo que hace el gato cuando tecleas rápido.",
            "No tienen movimientos para `:play()`. Los sencillos de la cabeza y del cuello se pueden [cambiar](change-builtin), los demás no.",
          ],
        },
      ],
    },
    {
      slug: "builtin-triggers",
      title: "Activadores incluidos",
      lead: "Los eventos de la propia app son scripts con la misma API. Aquí están, enteros.",
      blocks: [
        "En `config.json` se llaman por su id, sin `my-`. Para cambiar uno, ábrelo en «Activadores» y pulsa «Hacer una copia».",
        { h2: "Todos los activadores", id: "all" },
        { show: "triggers" },
        { h2: "Conviene saber", id: "notes" },
        {
          list: [
            "El más largo, `offline`, es también un buen ejemplo de cómo controlar un objeto: hace que el letrero de wifi se apague y se vuelva a encender.",
            "En Windows `airpods-connected`, `focus` y `screenshot` nunca están encendidos.",
            "Si están encendidos varios activadores con aspecto propio, cuenta el que tiene menos días al año.",
          ],
        },
      ],
    },
    {
      slug: "limits",
      title: "Límites",
      lead: "Todos los números en un solo sitio.",
      blocks: [
        { h2: "Scripts", id: "scripts" },
        {
          rows: [
            ["100", "activadores propios"],
            ["20", "activadores en el archivo de un objeto"],
            ["64 KB", "por archivo"],
            ["1–60", "caracteres en el nombre de un activador"],
            ["50 ms", "por llamada"],
            ["4 MB", "de memoria"],
            ["32", "oyentes con [on](on)"],
            ["32", "funciones esperando en [after](after)"],
            ["64", "órdenes a objetos a la vez"],
            ["20 × 200", "líneas y caracteres que se guardan de [print](print)"],
          ],
        },
        { h2: "Objetos", id: "things" },
        {
          rows: [
            ["200", "objetos propios"],
            ["256 KB", "por archivo"],
            ["1–40", "caracteres en el nombre de un objeto o un aspecto"],
            ["24", "colores"],
            ["1–12", "aspectos"],
            ["24", "movimientos"],
            ["12", "piezas en un aspecto o un movimiento"],
            ["1–24", "fotogramas en una pieza"],
            ["22 × 31", "casillas en un dibujo"],
            ["40", "casillas desde la esquina, para `x` e `y`"],
          ],
        },
        { h2: "Todo lo demás", id: "else" },
        {
          rows: [
            ["1–60", "caracteres en un id después de `my-`"],
            ["2 MB, 20", "el tamaño de un [archivo .kitty](kitty) y los activadores que lleva"],
            ["12", "conjuntos guardados"],
            ["1 s", "cada cuánto se leen los archivos y se pregunta a los activadores"],
          ],
        },
      ],
    },
    {
      slug: "troubleshooting",
      title: "Solución de problemas",
      lead: "Qué mirar cuando el gato no hace lo que quieres.",
      blocks: [
        { h2: "El gato no lleva el objeto", id: "not-worn" },
        {
          steps: [
            { title: "¿Está encendido el activador?", blocks: ["Ábrelo en «Activadores»: la página dice si está encendido ahora. Si hay un error, también está ahí."] },
            { title: "¿Está elegido para el objeto?", blocks: ["Un activador por sí solo no pone nada. Abre el objeto y mira sus activadores. Los que son [solo de este objeto](private-triggers) no hay que elegirlos."] },
            { title: "¿Está libre el sitio?", blocks: ["Quizá algo de más arriba en la lista ha ocupado la misma parte del gato. La página del objeto dice qué. Sube tu objeto en «Qué ponerse y cuándo»."] },
            { title: "¿Está por encima de «Nada»?", blocks: ["Lo que está debajo de esta línea nunca se lleva puesto."] },
          ],
        },
        "«Probárselo» ayuda a separar las dos cosas: si entonces el objeto se ve, el dibujo está bien, y el problema está en el activador o en el orden.",
        { h2: "El archivo no aparece", id: "no-file" },
        {
          list: [
            "Su nombre empieza por `my-`, y después solo hay letras latinas minúsculas, cifras y guiones.",
            "Termina en `.lua` y está en la carpeta `triggers`, o termina en `.json` y está en `things`.",
            "Tu editor no le ha añadido `.txt`.",
          ],
        },
        { h2: "Un activador nunca se enciende", id: "never-on" },
        "Imprime lo que ve y mira debajo de su código:",
        { example: "log.lua", file: "my-log.lua" },
        {
          list: [
            "El id de la app está escrito tal como lo imprime `system.apps.front`, con las mismas mayúsculas y minúsculas.",
            "`system` se lee dentro de la función, no al principio del archivo. Mira [Cómo funcionan los activadores](triggers#fresh).",
            "El campo se conoce en tu sistema: [algunos](system-more#macos) solo existen en macOS.",
          ],
        },
        { h2: "Errores en los scripts", id: "script-errors" },
        "Se muestran en la página del activador, con la línea. El script se queda parado hasta que cambies el archivo o lo apagues y lo enciendas.",
        {
          rows: [
            ["El archivo no llama a trigger(nombre, función).", "todo archivo necesita [trigger](trigger)"],
            ["trigger solo se puede llamar una vez por archivo", "haz un archivo para cada evento, o reúnelos en el [archivo de un objeto](private-triggers)"],
            ["trigger solo se puede llamar mientras se lee el archivo, no después", "llámalo en el propio archivo, no dentro de `after` ni de `on`"],
            ["los activadores de «my-mug» solo controlan «my-mug»", "para otros objetos haz un activador en la página «Activadores»"],
            ["la función del activador debe devolver true o false, pero ha devuelto …", "compara con algo, para que salga un `true` o un `false`"],
            ["no existe el evento «…»", "una errata en el nombre. La [lista de eventos](on#events) es corta"],
            ["el script tarda demasiado, tiene 50 ms cada vez", "un bucle no termina"],
            ["El script se ha quedado sin memoria: 4 MB es el máximo.", "una tabla o un texto crece sin parar"],
            ["attempt to index a nil value (field 'battery')", "este ordenador no tiene batería: comprueba antes si es `nil`"],
            ["attempt to call a nil value", "aquí no hay tal función. Mira [lo que hay](library#there)"],
          ],
        },
        { h2: "Errores en los objetos", id: "thing-errors" },
        "Se muestran en «Mis objetos». Mientras haya alguno, el gato lleva la última versión buena.",
        {
          rows: [
            ["fila 2, casilla 5: el color «q» no está en colors", "una letra del dibujo no tiene color. Para una casilla vacía escribe un punto"],
            ["«p»: «#fff» no es un color, debe ser como #ff990a", "hacen falta las seis cifras"],
            ["from y to solo van juntos", "una [transición](animation#transitions) necesita los dos aspectos"],
            ["colors: al teclado le falta el color «P», necesita o (contorno), …", "un [teclado](keyboards) necesita los cuatro colores"],
            ["esta versión no conoce el formato 2, debe ser 1", "el objeto se hizo para una versión más nueva de la app"],
          ],
        },
        { h2: "El script dice que no existe el objeto", id: "notes" },
        "Las líneas como «no existe el objeto «my-lmap»» debajo del código no son errores: el script sigue. Compara el id con el nombre del archivo.",
        { h2: "Otra cosa", id: "else" },
        "Abre un issue en [GitHub](https://github.com/lixelv/little-kitty/issues). Añade el archivo y lo que dice la app.",
      ],
    },
  ],
}

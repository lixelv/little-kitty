import type { Group } from ".."

export const start: Group = {
  title: "Premiers pas",
  pages: [
    {
      slug: "",
      title: "Introduction",
      lead: "Tout ce que porte le chat, et chaque raison de le porter, peut venir de toi. Dessine des objets en JSON, écris des événements en Lua et réunis-les.",
      blocks: [
        { demo: "coding" },
        "Cette casquette ne fait pas partie de l’app. Ce sont deux fichiers : `my-cap.json` est le dessin, et `my-coding.lua` dit quand la porter. Choisis une autre app au-dessus du code, et le chat enlève la casquette.",
        { h2: "Objets et déclencheurs", id: "kinds" },
        "Il y a deux sortes d’extensions, et chacune est un seul fichier.",
        {
          list: [
            "Un objet, c’est ce que le chat porte ou a près de lui : un bonnet, une écharpe, une tasse, un clavier. C’est un fichier JSON avec des dessins et des couleurs, et rien dedans ne peut s’exécuter. Voir [le fichier d’un objet](things).",
            "Un déclencheur est un événement : « l’éditeur de code est au premier plan », « c’est l’heure du déjeuner », « la batterie est faible ». C’est un petit script Lua qui répond `true` tant que c’est le cas. Voir [comment marchent les déclencheurs](triggers).",
          ],
        },
        "On les relie dans les réglages : choisis un ou plusieurs déclencheurs pour un objet, et le chat le porte tant qu’au moins l’un d’eux est actif. Un déclencheur peut servir à plusieurs objets. Ou donne à un objet [ses propres déclencheurs](private-triggers), directement sur sa page.",
        "Un déclencheur peut faire plus qu’habiller le chat. Avec [cat.thing](cat-thing), il change l’apparence d’un objet, joue un mouvement ou montre à quel point il est rempli.",
        { h2: "Comment le chat s’habille", id: "dressed" },
        "Les réglages ont une liste, « Quoi porter et quand ». Environ une fois par seconde, l’app la parcourt de haut en bas et met un objet si les deux conditions sont vraies :",
        {
          list: [
            "au moins un de ses déclencheurs répond `true` ;",
            "rien au-dessus dans la liste n’a déjà pris sa place sur le chat : la tête, les oreilles, le visage, le cou, les pattes, le clavier ou la place à côté.",
          ],
        },
        "C’est donc l’ordre qui décide. Quand la musique joue, le chat porte son casque et le bonnet attend, car le casque est plus haut et prend aussi la tête.",
        "Au départ, tes propres objets sont en haut, puis viennent ceux que tu choisis toi-même, en dessous les AirPods, le casque et compagnie, et ceux de saison en dernier. La chapka que tu as choisie reste donc sur sa tête au Nouvel An aussi. Tu peux déplacer n’importe lequel.",
        { h2: "Ce dont tu n’as pas besoin", id: "nothing-to-build" },
        {
          list: [
            "Ni compilation ni redémarrage. Enregistre le fichier dans n’importe quel éditeur, et l’app le relit en moins d’une seconde.",
            "Ni paquet ni compte. Un objet et ses déclencheurs s’enregistrent dans un seul [fichier .kitty](kitty), que tu peux envoyer à n’importe qui.",
            "Pas de code du tout pour les conditions simples. Il y a [un formulaire](trigger-form) pour les apps, pour la date et l’heure et pour la batterie, et il écrit le Lua pour toi.",
          ],
        },
        { h2: "Ce qu’un script ne peut pas faire", id: "safe" },
        "Les scripts ne commandent que le chat. Ils ne voient ni tes touches, ni le presse-papiers, ni les fichiers, ni les titres des fenêtres, ni le réseau. Chacun tourne à part, avec 50 ms par appel et 4 Mo de mémoire : une erreur n’arrête donc que lui. Les détails sont dans [Le langage et ses limites](library).",
        { h2: "Et ensuite", id: "next" },
        { cards: ["quick-start", "triggers", "things", "recipes"] },
      ],
    },
    {
      slug: "quick-start",
      title: "Démarrage rapide",
      lead: "Dessine un chapeau, écris un déclencheur de trois lignes et regarde le résultat sur ton propre chat. Il faut environ cinq minutes.",
      blocks: [
        { h2: "Dans l’app", id: "in-the-app" },
        {
          steps: [
            { title: "Ouvre les réglages", blocks: ["Fais un clic droit sur le chat, clique sur « Menu » et choisis « Réglages… ». Le même menu s’ouvre depuis l’icône près de l’horloge."] },
            {
              title: "Dessine un objet",
              blocks: [
                "Ouvre « Mes objets », clique sur « Nouvel objet » et choisis « Tête ». Dessine quelque chose au-dessus de la tête : le chat vivant à côté de la toile montre comment ça lui va. L’objet s’enregistre tout seul après le premier changement.",
                "Pas envie de dessiner ? Clique sur « À partir d’un modèle » et change les couleurs.",
              ],
            },
            {
              title: "Écris un déclencheur",
              blocks: [
                "Ouvre « Déclencheurs », clique sur « Nouveau déclencheur », puis sur « Écrire du code ». Colle ceci et clique sur « Enregistrer » :",
                { example: "coding.lua", file: "my-coding.lua" },
                "Les deux systèmes nomment les apps différemment : VS Code s’appelle `com.microsoft.VSCode` sur macOS et `code.exe` sur Windows. Le code de ces pages est celui du système que tu utilises. [system.apps](system-apps) montre comment trouver le nom de n’importe quelle app.",
              ],
            },
            { title: "Réunis-les", blocks: ["Reviens à ton objet, clique sur « Ajouter un déclencheur » et choisis « Coding »."] },
            { title: "Essaie", blocks: ["Passe à VS Code, et en moins d’une seconde le chat met l’objet. Passe à une autre app, et il l’enlève."] },
          ],
        },
        { h2: "Avec ton propre éditeur", id: "with-files" },
        "La même chose avec des fichiers. Le dossier de l’app :",
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          steps: [
            { title: "Enregistre le dessin", blocks: ["Mets ceci dans le dossier `things` :", { example: "party.json", file: "things/my-party.json" }] },
            { title: "Enregistre le déclencheur", blocks: ["Et ceci dans le dossier `triggers` :", { example: "hello.lua", file: "triggers/my-hello.lua" }] },
            {
              title: "Relie-les",
              blocks: [
                "Les deux sont maintenant apparus dans les réglages. Choisis-y le déclencheur « Hello » pour l’objet, ou fais-le dans `config.json` : l’app a déjà ajouté une ligne pour l’objet, il ne lui manque que le déclencheur.",
                { code: '{ "id": "my-party", "parts": ["top"], "when": ["my-hello"] }', lang: "json", file: "config.json, dans la liste \"accessories\"" },
              ],
            },
          ],
        },
        { note: "Le chat ne le porte toujours pas ? Quelque chose de plus haut dans la liste a peut-être pris sa place. La page de l’objet dit quoi. Plus de détails dans [Dépannage](troubleshooting)." },
        { h2: "Et maintenant", id: "next" },
        { cards: ["trigger", "pieces", "animation", "mcp"] },
      ],
    },
    {
      slug: "files",
      title: "Fichiers et dossiers",
      lead: "Où sont rangés tes objets et tes déclencheurs, quels noms ils peuvent avoir et quand l’app les lit.",
      blocks: [
        { h2: "Le dossier", id: "folder" },
        { mac: "~/Library/Application Support/com.lixelv.desktop-cat/", windows: "%APPDATA%\\com.lixelv.desktop-cat\\", lang: "text" },
        {
          code: "com.lixelv.desktop-cat/\n├── config.json          quoi porter et quand, et tous les réglages\n├── things/\n│   ├── my-cap.json      un objet\n│   ├── my-cap.lua       les déclencheurs de cet objet seulement\n│   ├── scarf.json       un objet de l’app que tu as modifié\n│   └── before/          la version précédente de chaque objet\n└── triggers/\n    ├── my-coding.lua    un déclencheur\n    └── before/          la version précédente de chaque déclencheur",
          lang: "text",
          file: "Le dossier",
        },
        { h2: "Les noms sont des ids", id: "names" },
        "Le nom d’un fichier sans son extension est l’id de l’objet ou du déclencheur. Un id commence par `my-`, puis compte 1 à 60 lettres latines minuscules, chiffres et tirets. L’app ne touche pas aux fichiers qui portent d’autres noms. Il y a deux exceptions, toutes deux dans `things` : `my-cap.lua` contient les [déclencheurs d’un objet](private-triggers), et un fichier comme `scarf.json` est un [objet intégré modifié](change-builtin).",
        "C’est par l’id qu’un script trouve un objet, `cat.thing(\"my-cap\")`, et que `config.json` trouve un déclencheur, `\"when\": [\"my-coding\"]`. Les réglages affichent un autre nom, celui qui est dans le fichier, et il peut être dans n’importe quelle langue.",
        { note: "Quand tu crées quelque chose dans les réglages, l’app tire l’id de son nom. Il reste le même si tu changes le nom plus tard, pour que les scripts ne le perdent pas. La page d’un déclencheur ou d’un objet utilise le même fichier : tu peux donc travailler aux deux endroits." },
        { h2: "Quand une modification se voit", id: "reload" },
        "L’app regarde les dossiers environ une fois par seconde.",
        {
          list: [
            "Un déclencheur modifié repart de zéro : ses variables sont de nouveau vides, et ce qu’il a dit aux objets est oublié.",
            "Un objet modifié est aussitôt redessiné sur le chat.",
            "Un objet dont le fichier contient une erreur ne disparaît pas : le chat porte la dernière bonne version, et « Mes objets » montre ce qui ne va pas.",
            "Un déclencheur qui contient une erreur s’arrête et reste inactif, et « Déclencheurs » montre la ligne.",
          ],
        },
        { h2: "Versions précédentes", id: "before" },
        "Avant que Claude Code modifie un de tes fichiers, et avant que tu en supprimes un dans les réglages, l’app en garde une copie dans le dossier `before`, une par id. « Revenir à la version précédente » et « Restaurer » dans les réglages la ramènent. Ce que tu modifies dans ton propre éditeur n’y est pas gardé : utilise git si tu veux tout l’historique.",
        { h2: "Combien, et de quelle taille", id: "limits" },
        { rows: [["100", "déclencheurs, jusqu’à 64 Ko chacun"], ["200", "objets, jusqu’à 256 Ko chacun"]] },
      ],
    },
    {
      slug: "config",
      title: "config.json",
      lead: "Tous les réglages dans un seul fichier. La fenêtre des réglages l’écrit, et tu peux aussi le modifier à la main.",
      blocks: [
        {
          code: '{\n  "language": "system",\n  "color": "system",\n  "size": "normal",\n  "accessories": [\n    { "id": "headphones", "parts": ["ears", "top"], "when": ["audio-playing"], "style": "mono" },\n    { "id": "my-cap", "parts": ["top"], "when": ["my-coding", "my-weekend"] },\n    { "id": "none", "parts": ["ears", "top", "face", "paws", "neck", "fire", "desk", "side"], "when": ["always"] }\n  ]\n}',
          lang: "json",
          file: "config.json, abrégé",
        },
        "Une modification se voit en moins d’une seconde. S’il y a une erreur dans le fichier, l’app ne l’écrase pas : le chat reste habillé selon la dernière bonne version, et les réglages disent ce qui ne va pas. Ce que tu omets prend sa valeur par défaut, et un champ que l’app ne connaît pas est une erreur.",
        { h2: "accessories", id: "accessories" },
        "La liste « Quoi porter et quand », du plus important au moins important. Une de ses lignes :",
        {
          api: [
            ["id", "string", "un objet : un des [objets intégrés](builtin-things) ou un des tiens"],
            ["parts", "string[]", "les places qu’il prend. Pour tes propres objets, l’app les remplit d’après le fichier de l’objet"],
            ["when", "string[]", "des déclencheurs : [intégrés](builtin-triggers) ou à toi. Un seul suffit. Une liste vide veut dire jamais"],
            ["style?", "string", "l’apparence qu’il a, une de ses [apparences](looks). Sans elle, la première"],
            ["styles?", "object", "d’autres apparences pour certains des déclencheurs : `{ \"new-year\": \"red\" }`"],
          ],
        },
        "La ligne `none` doit être là, avec `always` pour seul déclencheur. Rien de ce qui est en dessous n’est porté : c’est donc un bon endroit pour ce que tu veux garder sans le voir.",
        { note: "Un nouvel objet à toi reçoit sa ligne tout seul, tout en haut, donc il l’emporte sur les autres. Il n’a pas encore de déclencheurs : il te reste à remplir `when`. Les [déclencheurs d’un objet](private-triggers) ne sont pas indiqués ici : ils marchent de toute façon." },
        { h2: "Les autres champs", id: "fields" },
        {
          api: [
            ["language", '"system" | "en" | "ru" | "de" | "es" | "fr" | "ja" | "zh" | "ko"', "celle de l’app elle-même"],
            ["color", "string", "`system`, `black`, `white`, `ginger`, `calico`, `siamese`, `ragdoll` ou `chinchilla`"],
            ["size", '"small" | "normal" | "large"', "3, 4 ou 6 points par case"],
            ["clickThrough", "boolean", "la souris ne remarque pas le chat. `false` par défaut"],
            ["autostart", "boolean", "démarrer avec le système. `true` par défaut"],
            ["clipboard", "boolean", "le chat tient ce que tu as copié. `true` par défaut"],
            ["hidden", "boolean", "personne d’autre ne voit le chat dans les enregistrements et les partages d’écran. `false` par défaut"],
            ["audio.ignore", "string[]", "ids des apps dont le son n’est pas de la musique"],
            ["triggersOff", "string[]", "tes déclencheurs désactivés"],
            ["outfits", "object[]", "tenues enregistrées : chacune a un `name`, un `color` et une liste `accessories`. Jusqu’à 12"],
            ["mcp", "boolean", "si [Claude Code](mcp) peut travailler sur tes objets. `false` par défaut"],
          ],
        },
      ],
    },
  ],
}

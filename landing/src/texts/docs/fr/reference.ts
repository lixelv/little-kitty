import type { Group } from ".."

export const reference: Group = {
  title: "Référence",
  pages: [
    {
      slug: "builtin-things",
      title: "Objets intégrés",
      lead: "Ce que l’app apporte avec elle : les ids pour les scripts et `config.json`, et les apparences de chaque objet.",
      blocks: [
        { h2: "Utilisation", id: "usage" },
        "Utilise l’id dans [cat.thing](cat-thing) et dans la liste `accessories` de [config.json](config).",
        { code: 'cat.thing("headphones"):look("retro")\ncat.thing("santa-hat"):worn()', lang: "lua" },
        { h2: "Tous les objets", id: "all" },
        { show: "things" },
        { h2: "Bon à savoir", id: "notes" },
        {
          list: [
            "Un objet que ta frappe n’a pas encore ouvert n’est pas porté, et une apparence qui n’est pas ouverte est dessinée comme la première.",
            "Ceux qui commencent par `fire-` sont ce que fait le chat quand tu tapes vite.",
            "Ils n’ont pas de mouvements pour `:play()`. Les objets simples pour la tête et le cou peuvent être [modifiés](change-builtin), les autres non.",
          ],
        },
      ],
    },
    {
      slug: "builtin-triggers",
      title: "Déclencheurs intégrés",
      lead: "Les événements de l’app elle-même sont des scripts avec la même API. Les voici en entier.",
      blocks: [
        "Dans `config.json`, on les appelle par leur id, sans `my-`. Pour en modifier un, ouvre-le dans « Déclencheurs » et clique sur « Faire une copie ».",
        { h2: "Tous les déclencheurs", id: "all" },
        { show: "triggers" },
        { h2: "Bon à savoir", id: "notes" },
        {
          list: [
            "Le plus long, `offline`, est aussi un bon exemple de la façon de commander un objet : il fait s’éteindre et se rallumer l’enseigne Wi‑Fi.",
            "Sur Windows, `airpods-connected`, `focus` et `screenshot` ne sont jamais actifs.",
            "Si plusieurs déclencheurs qui ont leur propre apparence sont actifs, c’est celui qui a le moins de jours dans l’année qui compte.",
          ],
        },
      ],
    },
    {
      slug: "limits",
      title: "Limites",
      lead: "Tous les chiffres au même endroit.",
      blocks: [
        { h2: "Scripts", id: "scripts" },
        {
          rows: [
            ["100", "déclencheurs à toi"],
            ["20", "déclencheurs dans le fichier d’un objet"],
            ["64 Ko", "pour un fichier"],
            ["1–60", "caractères dans le nom d’un déclencheur"],
            ["50 ms", "pour un appel"],
            ["4 Mo", "de mémoire"],
            ["32", "écouteurs avec [on](on)"],
            ["32", "fonctions en attente dans [after](after)"],
            ["64", "ordres aux objets à la fois"],
            ["20 × 200", "lignes et caractères gardés de [print](print)"],
          ],
        },
        { h2: "Objets", id: "things" },
        {
          rows: [
            ["200", "objets à toi"],
            ["256 Ko", "pour un fichier"],
            ["1–40", "caractères dans le nom d’un objet ou d’une apparence"],
            ["24", "couleurs"],
            ["1–12", "apparences"],
            ["24", "mouvements"],
            ["12", "pièces dans une apparence ou un mouvement"],
            ["1–24", "images dans une pièce"],
            ["22 × 31", "cases dans un dessin"],
            ["40", "cases depuis le coin, pour `x` et `y`"],
          ],
        },
        { h2: "Tout le reste", id: "else" },
        {
          rows: [
            ["1–60", "caractères dans un id après `my-`"],
            ["2 Mo, 20", "la taille d’un [fichier .kitty](kitty) et les déclencheurs qu’il contient"],
            ["12", "tenues enregistrées"],
            ["1 s", "à quelle fréquence les fichiers sont lus et les déclencheurs interrogés"],
          ],
        },
      ],
    },
    {
      slug: "troubleshooting",
      title: "Dépannage",
      lead: "Où regarder quand le chat ne fait pas ce que tu veux.",
      blocks: [
        { h2: "Le chat ne porte pas l’objet", id: "not-worn" },
        {
          steps: [
            { title: "Le déclencheur est-il actif ?", blocks: ["Ouvre-le dans « Déclencheurs » : la page dit s’il est actif en ce moment. S’il y a une erreur, elle y est aussi."] },
            { title: "Est-il choisi pour l’objet ?", blocks: ["Un déclencheur ne met rien tout seul. Ouvre l’objet et regarde ses déclencheurs. Ceux qui sont [à cet objet seulement](private-triggers) n’ont pas à être choisis."] },
            { title: "La place est-elle libre ?", blocks: ["Quelque chose de plus haut dans la liste a peut-être pris la même partie du chat. La page de l’objet dit quoi. Fais monter ton objet dans « Quoi porter et quand »."] },
            { title: "Est-il au-dessus de « Rien » ?", blocks: ["Ce qui est sous cette ligne n’est jamais porté."] },
          ],
        },
        "« Essayer » aide à distinguer les deux côtés : si on voit alors l’objet, le dessin est bon, et le problème vient du déclencheur ou de l’ordre.",
        { h2: "Le fichier n’apparaît pas", id: "no-file" },
        {
          list: [
            "Son nom commence par `my-`, et ensuite il n’y a que des lettres latines minuscules, des chiffres et des tirets.",
            "Il finit par `.lua` et se trouve dans le dossier `triggers`, ou il finit par `.json` et se trouve dans `things`.",
            "Ton éditeur ne lui a pas ajouté `.txt`.",
          ],
        },
        { h2: "Un déclencheur ne s’active jamais", id: "never-on" },
        "Affiche ce qu’il voit et regarde sous son code :",
        { example: "log.lua", file: "my-log.lua" },
        {
          list: [
            "L’id de l’app est écrit exactement comme `system.apps.front` l’affiche, avec les mêmes majuscules et minuscules.",
            "`system` est lu dans la fonction, pas en haut du fichier. Voir [Comment marchent les déclencheurs](triggers#fresh).",
            "Le champ est connu sur ton système : [certains](system-more#macos) n’existent que sur macOS.",
          ],
        },
        { h2: "Erreurs dans les scripts", id: "script-errors" },
        "Elles s’affichent sur la page du déclencheur, avec la ligne. Le script reste arrêté jusqu’à ce que tu modifies le fichier, ou que tu le désactives puis le réactives.",
        {
          rows: [
            ["Le fichier n’appelle pas trigger(nom, fonction).", "chaque fichier a besoin de [trigger](trigger)"],
            ["trigger ne peut être appelé qu’une fois par fichier", "fais un fichier pour chaque événement, ou réunis-les dans le [fichier d’un objet](private-triggers)"],
            ["trigger ne peut être appelé que pendant la lecture du fichier, pas après", "appelle-le dans le fichier même, pas dans `after` ni dans `on`"],
            ["les déclencheurs de « my-mug » ne commandent que « my-mug »", "pour d’autres objets, fais un déclencheur sur la page « Déclencheurs »"],
            ["la fonction du déclencheur doit renvoyer true ou false, mais elle a renvoyé …", "compare avec quelque chose, pour obtenir un `true` ou un `false`"],
            ["il n’y a pas d’événement « … »", "une faute de frappe dans le nom. La [liste des événements](on#events) est courte"],
            ["le script prend trop de temps, il a 50 ms à chaque fois", "une boucle ne se termine pas"],
            ["Le script n’a plus de mémoire : 4 Mo est le maximum.", "une table ou un texte grandit sans cesse"],
            ["attempt to index a nil value (field 'battery')", "cet ordinateur n’a pas de batterie : vérifie d’abord si c’est `nil`"],
            ["attempt to call a nil value", "cette fonction n’existe pas ici. Voir [ce qu’il y a](library#there)"],
          ],
        },
        { h2: "Erreurs dans les objets", id: "thing-errors" },
        "Elles s’affichent dans « Mes objets ». Tant qu’il y en a une, le chat porte la dernière bonne version.",
        {
          rows: [
            ["ligne 2, case 5 : il n’y a pas de couleur « q » dans colors", "une lettre du dessin n’a pas de couleur. Pour une case vide, écris un point"],
            ["« p » : « #fff » n’est pas une couleur, il faut quelque chose comme #ff990a", "il faut les six chiffres"],
            ["from et to ne vont qu’ensemble", "une [transition](animation#transitions) a besoin des deux apparences"],
            ["colors : il manque au clavier la couleur « P », il lui faut o (contour), …", "un [clavier](keyboards) a besoin des quatre couleurs"],
            ["cette version ne connaît pas le format 2, il faut 1", "l’objet a été fait pour une version plus récente de l’app"],
          ],
        },
        { h2: "Le script dit qu’il n’y a pas d’objet", id: "notes" },
        "Les lignes comme « il n’y a pas d’objet « my-lmap » » sous le code ne sont pas des erreurs : le script continue. Compare l’id avec le nom du fichier.",
        { h2: "Autre chose", id: "else" },
        "Ouvre un ticket sur [GitHub](https://github.com/lixelv/little-kitty/issues). Joins le fichier et ce que dit l’app.",
      ],
    },
  ],
}

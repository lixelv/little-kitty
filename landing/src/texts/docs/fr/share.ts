import type { Group } from ".."

export const share: Group = {
  title: "Partager",
  pages: [
    {
      slug: "kitty",
      title: "Fichiers .kitty",
      lead: "Un fichier avec un objet et ses déclencheurs. Envoie-le à quelqu’un, et son chat pourra le porter aussi.",
      blocks: [
        { h2: "Enregistrer", id: "save" },
        "Ouvre l’objet dans « Mes objets » et clique sur « Enregistrer en fichier ». Le fichier apparaît dans Téléchargements. Il contient :",
        {
          list: [
            "l’objet lui-même, avec toutes ses apparences et tous ses mouvements ;",
            "les [déclencheurs de cet objet seulement](private-triggers) ;",
            "tes déclencheurs choisis pour lui ;",
            "tes déclencheurs qui le commandent avec [cat.thing](cat-thing), choisis ou non.",
          ],
        },
        "Les déclencheurs intégrés ne sont pas copiés, seulement nommés : tout le monde les a.",
        { h2: "Ouvrir", id: "open" },
        "Double-clique sur le fichier, dépose-le sur la fenêtre des réglages ou clique sur « Ouvrir un fichier ». Avant tout ajout, tu vois le dessin et tout le code. Rien ne s’exécute avant que tu cliques sur « Ajouter ».",
        { h2: "Ce qui arrive aux noms", id: "names" },
        "Si tu as déjà un objet ou un déclencheur avec le même id, le nouveau en reçoit un autre, et les scripts du fichier sont adaptés. Rien de ce qui est à toi n’est écrasé.",
        "La condition « Toujours » ne vient pas avec le fichier, pour qu’un nouvel objet ne prenne pas la place de ce que porte le chat. Ses autres déclencheurs viennent avec lui.",
        { h2: "Limites", id: "limits" },
        { rows: [["2 Mo", "pour un fichier"], ["20", "déclencheurs à toi dedans"]] },
        { h2: "Est-ce sûr ?", id: "safe" },
        "Un objet n’est qu’un dessin. Un déclencheur ne commande que le chat : il n’a aucun accès à tes touches, à tes fichiers ou au réseau. Voir [Le langage et ses limites](library#privacy).",
        { note: "Si ton objet dépend d’une app, pense à ceux qui ont l’autre système : `com.spotify.client` sur macOS est `spotify.exe` sur Windows. Demande les deux et relie-les avec `or`." },
      ],
    },
    {
      slug: "mcp",
      title: "Claude Code",
      lead: "LittleKitty est aussi un serveur MCP : Claude Code peut donc dessiner un objet, le regarder et l’essayer sur ton chat.",
      blocks: [
        { h2: "Se connecter", id: "connect" },
        {
          steps: [
            { title: "Autorise-le", blocks: ["Dans les réglages, ouvre « Avancé » et active « Le laisser dessiner des objets et écrire des déclencheurs ». C’est désactivé par défaut."] },
            { title: "Ajoute le serveur", blocks: ["Copie la commande au même endroit et lance-la dans un terminal, sur Windows dans PowerShell. Si l’app est là où l’installeur la met, la commande est :", { mac: 'claude mcp add --scope user littlekitty -- "/Applications/LittleKitty.app/Contents/MacOS/LittleKitty" mcp', windows: 'claude mcp add --scope user littlekitty -- "$env:LOCALAPPDATA\\LittleKitty\\LittleKitty.exe" mcp', lang: "bash" }] },
            { title: "Demande quelque chose", blocks: ["« Dessine à mon chat un chapeau de magicien avec des étoiles qui scintillent, et fais-le-lui porter après minuit. »"] },
          ],
        },
        "L’app doit être en marche : le serveur lui transmet tout.",
        { h2: "Outils", id: "tools" },
        {
          rows: [
            ["guide", "le format des objets et l’API Lua, à lire en premier par le modèle"],
            ["list", "tes objets et tes déclencheurs, ce qui ne va pas chez eux, et quels objets intégrés peuvent être modifiés"],
            ["read", "un fichier"],
            ["save_thing", "vérifie un objet et l’enregistre"],
            ["save_trigger", "vérifie un déclencheur, l’exécute sur des données inventées et l’enregistre : pour tous les objets ou [pour un seul](private-triggers)"],
            ["preview", "une image de l’objet sur des chats : dans toute pose, apparence ou couleur, image par image aussi"],
            ["try_on", "le met à ton chat pendant 30 secondes"],
            ["delete", "supprime un objet ou un déclencheur, ou remet un objet intégré comme au départ"],
          ],
        },
        "C’est grâce à `preview` que ça marche bien : le modèle voit ce qu’il a dessiné et le corrige.",
        { h2: "Ce à quoi il a accès", id: "reach" },
        {
          list: [
            "Seulement tes propres objets et déclencheurs, et les [objets intégrés simples](change-builtin) déjà ouverts. Il ne change pas les réglages.",
            "Il n’apprend rien de tes touches, du presse-papiers, des apps ouvertes ni de l’état de l’ordinateur.",
            "Avant qu’il modifie ou supprime un fichier, l’app garde la version précédente. « Restaurer » la ramène.",
            "Il passe par un socket local que seul ton utilisateur peut ouvrir. Aucun port n’est ouvert, et quand l’interrupteur est éteint, il n’y a pas de socket non plus.",
          ],
        },
        { h2: "Autres programmes", id: "others" },
        "Le serveur parle MCP par stdin et stdout : d’autres programmes compatibles devraient donc pouvoir s’en servir aussi. La commande est le même chemin suivi du mot `mcp`. Personne ne l’a encore essayé avec d’autres programmes.",
      ],
    },
  ],
}

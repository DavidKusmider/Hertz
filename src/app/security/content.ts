import type { Lang } from "@/i18n";

export type Place = "you" | "proxy" | "friend" | "server" | "auth" | "database" | "files";
interface Entry { name: string; text: string }

const en = {
  title: "How Hertz keeps a secret",
  intro: "A message is written on one device and read on another. Everything between them only carries noise. This page shows how, with the real code of the app: the examples run in your browser and nothing is sent.",
  contents: "On this page",
  journey: {
    title: "Follow a message",
    intro: "These are the real parts of Hertz. Go step by step, and watch who can read the text.",
    places: { you: "Your browser", proxy: "HTTPS proxy", friend: "Your friend", server: "Hertz server", auth: "Accounts", database: "Database", files: "Files" } as Record<Place, string>,
    sample: "Same place at eight?",
    readable: "What can be read here",
    play: "Play", pause: "Pause", next: "Next step", back: "Step back",
    steps: [
      { name: "Your browser encrypts", text: "It makes a new random key for this message only, and encrypts the text with AES-256-GCM. Then it encrypts that key once for each member, and signs the result." },
      { name: "HTTPS carries it", text: "The encrypted envelope travels in a second layer: the HTTPS connection. The proxy (Caddy) opens this layer, and finds only the envelope." },
      { name: "The server checks who you are", text: "It asks the accounts service if your session is valid. It cannot check what you wrote, because it cannot read it." },
      { name: "The database stores the envelope", text: "Its own rules decide if you may write in this conversation. Even a mistake in the site’s code cannot get around them." },
      { name: "Your friend is told at once", text: "The server sends the same envelope over an open connection (a WebSocket), only to the members of the conversation." },
      { name: "Your friend’s browser decrypts", text: "Their private key opens the message key, and the message key opens the text. The signature proves that you wrote it." },
    ] as Entry[],
  },
  keys: {
    title: "A padlock you give away, a key you keep",
    text: "Your browser makes two keys that belong together. The public key is like an open padlock: everybody can have a copy and close it on a message. Only the private key opens it again, and it stays in your browser. Even the scripts of the page can use it but not read it.",
    close: "Close the padlock", open: "Open with the private key",
    anyone: "Anyone can do this, with your public key.", only: "Only you can do this, with your private key.",
    letter: "See you soon", 
    detail: "Hertz uses RSA-OAEP with 3072 bits to close and open, and a second pair, ECDSA P-256, to sign.",
  },
  lab: {
    title: "Take an envelope apart",
    intro: "This is the encryption of Hertz itself, not an imitation. Ada writes to Bob. Eve is curious.",
    start: "Make the keys of Ada, Bob and Eve", working: "Making the keys…", failed: "This browser cannot encrypt here. Open the page over HTTPS.",
    message: "Ada’s message", sample: "The key is under the blue pot.", envelope: "What leaves Ada’s browser", choose: "Choose a part to see what it does.",
    bytes: "{count} characters",
    parts: {
      data: { name: "The text", text: "The message, encrypted with AES-256-GCM. If one bit changes, it does not open at all." },
      iv: { name: "The nonce", text: "A random number used once. With it, the same text never gives the same result twice." },
      ada: { name: "The key, for Ada", text: "The key of this message, encrypted for Ada herself. Without it she could not read her own message later." },
      bob: { name: "The key, for Bob", text: "The same key, encrypted with Bob’s public key. A group of ten has ten of these." },
      sig: { name: "The signature", text: "Made with Ada’s private signing key. Bob’s browser checks it with her public key." },
    } as Record<"data" | "iv" | "ada" | "bob" | "sig", Entry>,
    tries: "Now try to open it",
    attempts: {
      bob: { name: "Open it as Bob", text: "Bob’s private key fits." },
      eve: { name: "Open it as Eve", text: "Eve has the envelope, but her private key does not open Bob’s copy." },
      change: { name: "Change one character", text: "AES-GCM notices that the text is not the one that was encrypted." },
      move: { name: "Move it to another conversation", text: "The conversation is sealed into the message, so a copy elsewhere does not open." },
      author: { name: "Say that Eve wrote it", text: "The author is sealed into it too, so it cannot be given to somebody else." },
    } as Record<"bob" | "eve" | "change" | "move" | "author", Entry>,
    opened: "It opens: “{text}”", verified: "The signature is Ada’s.", unverified: "The signature does not match.", refused: "It does not open.",
  },
  signal: {
    title: "The signal: is this really your friend?",
    text: "Encryption is useless if you encrypt for the wrong person. So Hertz draws a wave and a code from each public key, with SHA-256. Compare them in person or on a call. If a friend’s key changes one day, Hertz warns you.",
    label: "Change one letter", sample: "Bob’s public key",
    grid: "Each square is one of the 256 bits of the result.",
    changed: "{count} of 256 bits changed with your last edit. About half is normal: a small change gives a completely different signal.",
    start: "Edit the text to see how much changes.",
  },
  words: {
    title: "Why 12 words are enough",
    text: "The 12 words are 128 random bits in a form that you can write down. Your browser uses them to encrypt a backup of your private keys. The server stores the backup, but never sees the words. The chart shows the average time to guess a secret that was chosen at random.",
    speed: "Guesses per second",
    speeds: ["One thousand", "One trillion", "One billion billion"],
    rows: ["A PIN with 4 digits", "8 lowercase letters", "10 characters of all kinds", "The 12 words of Hertz"],
    bits: "{bits} bits",
    note: "Passwords that people invent are much easier to guess than random ones. That is why your messages depend on the words and not on your password.",
    units: { instant: "less than a second", seconds: "{n} seconds", minutes: "{n} minutes", hours: "{n} hours", days: "{n} days", years: "{n} years", powers: "about 10{power} years" },
  },
  weight: {
    title: "What a group costs",
    text: "Every member needs their own copy of the message key. The text itself is encrypted once, whatever the size of the group.",
    members: "Members: {count}", total: "A message of 40 characters becomes {size}.",
    rows: ["The text", "The keys", "The signature and the rest"],
  },
  threats: {
    title: "What if…", intro: "No system stops everything. Choose a situation.",
    gets: "What they get", not: "What they do not get", act: "What you can do",
    cases: [
      { name: "Somebody listens to your Wi-Fi", gets: "That you use this site, when, and roughly how much data goes through.", not: "Your messages, your password, or who you write to.", act: "Nothing. HTTPS is always on." },
      { name: "The database is stolen", gets: "Names, email addresses, who talks to whom and when, and the names of groups. Also password hashes (bcrypt) and encrypted key backups.", not: "Any message, file or private key.", act: "Change your password. Your 12 words stay safe." },
      { name: "Somebody has your password", gets: "Your account: your friends, your groups and your profile. They can also start again with a new key.", not: "Your earlier messages: they need your 12 words. And a new key warns all your friends.", act: "Turn on two-factor sign-in in your profile: the password alone is then not enough." },
      { name: "Your unlocked computer is taken", gets: "Everything that you can read in that browser.", not: "Your 12 words, if you did not keep them on it.", act: "From another device, open your profile and sign the computer out." },
      { name: "The server is taken over", gets: "What the database holds, and from then on they could send you a changed page that reads what you type.", not: "The messages already stored, as long as you do not open the changed page.", act: "This is the limit of every encrypted site that runs in a browser. An app that you install is harder to change without being noticed." },
    ],
  },
  around: {
    title: "Around the messages",
    items: [
      { name: "Sessions", text: "The sign-in cookie cannot be read by scripts, is not sent when another site posts a form to Hertz, and only travels over HTTPS. You see your devices in your profile and can sign each one out." },
      { name: "Two-factor sign-in", text: "Optional. Once it is on, the database itself refuses every session that has not passed the second step." },
      { name: "Passwords", text: "At least 10 characters, stored as bcrypt hashes. Nobody can read them, including us." },
      { name: "Access rules", text: "They live in the database (row level security): each person only gets the rows of their own conversations." },
      { name: "Files", text: "Each file has its own AES-256 key, which travels inside the encrypted message. The server stores the file without its name or type." },
      { name: "Search", text: "Your browser decrypts your latest messages and searches in them. The server never knows what you look for." },
    ] as Entry[],
  },
  limits: {
    title: "What Hertz does not do",
    items: [
      "It does not hide who writes to whom, when, or the names of groups.",
      "It has no forward secrecy: somebody who gets your private key can also read your earlier messages, if they have the envelopes. Signal changes its keys all the time to avoid this.",
      "It cannot give you back lost words. Your old messages would stay closed.",
      "It is a student project, and no independent expert has checked it. For a secret that puts somebody in danger, use Signal.",
    ],
  },
  end: "The code is public. You can check every sentence of this page.", code: "Read the code",
};

export type Content = typeof en;

const fr: Content = {
  title: "Comment Hertz garde un secret",
  intro: "Un message est écrit sur un appareil et lu sur un autre. Entre les deux, tout ne transporte que du bruit. Cette page montre comment, avec le vrai code de l’application : les exemples tournent dans votre navigateur et rien n’est envoyé.",
  contents: "Sur cette page",
  journey: {
    title: "Suivez un message",
    intro: "Voici les vraies parties de Hertz. Avancez pas à pas et regardez qui peut lire le texte.",
    places: { you: "Votre navigateur", proxy: "Proxy HTTPS", friend: "Votre ami", server: "Serveur Hertz", auth: "Comptes", database: "Base de données", files: "Fichiers" },
    sample: "Même endroit à 20 h ?",
    readable: "Ce qu’on peut lire ici",
    play: "Lancer", pause: "Pause", next: "Étape suivante", back: "Étape précédente",
    steps: [
      { name: "Votre navigateur chiffre", text: "Il crée une clé aléatoire pour ce seul message et chiffre le texte avec AES-256-GCM. Puis il chiffre cette clé une fois pour chaque membre, et signe le résultat." },
      { name: "HTTPS le transporte", text: "L’enveloppe chiffrée voyage dans une deuxième couche : la connexion HTTPS. Le proxy (Caddy) ouvre cette couche et n’y trouve que l’enveloppe." },
      { name: "Le serveur vérifie qui vous êtes", text: "Il demande au service des comptes si votre session est valide. Il ne peut pas vérifier ce que vous avez écrit, car il ne peut pas le lire." },
      { name: "La base de données range l’enveloppe", text: "Ses propres règles décident si vous pouvez écrire dans cette conversation. Même une erreur dans le code du site ne peut pas les contourner." },
      { name: "Votre ami est prévenu aussitôt", text: "Le serveur envoie la même enveloppe par une connexion ouverte (un WebSocket), seulement aux membres de la conversation." },
      { name: "Le navigateur de votre ami déchiffre", text: "Sa clé privée ouvre la clé du message, et la clé du message ouvre le texte. La signature prouve que c’est bien vous." },
    ],
  },
  keys: {
    title: "Un cadenas à donner, une clé à garder",
    text: "Votre navigateur crée deux clés qui vont ensemble. La clé publique est comme un cadenas ouvert : tout le monde peut en avoir une copie et le fermer sur un message. Seule la clé privée l’ouvre à nouveau, et elle reste dans votre navigateur. Même les scripts de la page peuvent s’en servir, mais pas la lire.",
    close: "Fermer le cadenas", open: "Ouvrir avec la clé privée",
    anyone: "Tout le monde peut le faire, avec votre clé publique.", only: "Vous seul pouvez le faire, avec votre clé privée.",
    letter: "À bientôt",
    detail: "Hertz utilise RSA-OAEP avec 3072 bits pour fermer et ouvrir, et une deuxième paire, ECDSA P-256, pour signer.",
  },
  lab: {
    title: "Démontez une enveloppe",
    intro: "C’est le chiffrement de Hertz lui-même, pas une imitation. Ada écrit à Bob. Eve est curieuse.",
    start: "Créer les clés d’Ada, de Bob et d’Eve", working: "Création des clés…", failed: "Ce navigateur ne peut pas chiffrer ici. Ouvrez la page en HTTPS.",
    message: "Le message d’Ada", sample: "La clé est sous le pot bleu.", envelope: "Ce qui quitte le navigateur d’Ada", choose: "Choisissez une partie pour voir à quoi elle sert.",
    bytes: "{count} caractères",
    parts: {
      data: { name: "Le texte", text: "Le message, chiffré avec AES-256-GCM. Si un seul bit change, il ne s’ouvre plus du tout." },
      iv: { name: "Le nonce", text: "Un nombre aléatoire utilisé une seule fois. Grâce à lui, le même texte ne donne jamais deux fois le même résultat." },
      ada: { name: "La clé, pour Ada", text: "La clé de ce message, chiffrée pour Ada elle-même. Sans elle, Ada ne pourrait pas relire son propre message." },
      bob: { name: "La clé, pour Bob", text: "La même clé, chiffrée avec la clé publique de Bob. Un groupe de dix en contient dix." },
      sig: { name: "La signature", text: "Faite avec la clé privée de signature d’Ada. Le navigateur de Bob la vérifie avec sa clé publique." },
    },
    tries: "Essayez maintenant de l’ouvrir",
    attempts: {
      bob: { name: "L’ouvrir en tant que Bob", text: "La clé privée de Bob correspond." },
      eve: { name: "L’ouvrir en tant qu’Eve", text: "Eve a l’enveloppe, mais sa clé privée n’ouvre pas la copie de Bob." },
      change: { name: "Changer un caractère", text: "AES-GCM remarque que le texte n’est plus celui qui a été chiffré." },
      move: { name: "La déplacer dans une autre conversation", text: "La conversation est scellée dans le message : une copie ailleurs ne s’ouvre pas." },
      author: { name: "Dire qu’Eve l’a écrite", text: "L’auteur y est scellé aussi : on ne peut pas l’attribuer à quelqu’un d’autre." },
    },
    opened: "Elle s’ouvre : « {text} »", verified: "La signature est celle d’Ada.", unverified: "La signature ne correspond pas.", refused: "Elle ne s’ouvre pas.",
  },
  signal: {
    title: "Le signal : est-ce vraiment votre ami ?",
    text: "Chiffrer ne sert à rien si l’on chiffre pour la mauvaise personne. Hertz dessine donc une onde et un code à partir de chaque clé publique, avec SHA-256. Comparez-les de vive voix. Si la clé d’un ami change un jour, Hertz vous prévient.",
    label: "Changez une lettre", sample: "La clé publique de Bob",
    grid: "Chaque carré est l’un des 256 bits du résultat.",
    changed: "{count} bits sur 256 ont changé avec votre dernière modification. Environ la moitié, c’est normal : un petit changement donne un signal complètement différent.",
    start: "Modifiez le texte pour voir ce qui change.",
  },
  words: {
    title: "Pourquoi 12 mots suffisent",
    text: "Les 12 mots sont 128 bits aléatoires, sous une forme que l’on peut noter. Votre navigateur s’en sert pour chiffrer une sauvegarde de vos clés privées. Le serveur garde la sauvegarde, mais ne voit jamais les mots. Le graphique montre le temps moyen pour deviner un secret choisi au hasard.",
    speed: "Essais par seconde",
    speeds: ["Mille", "Mille milliards", "Un milliard de milliards"],
    rows: ["Un code PIN à 4 chiffres", "8 lettres minuscules", "10 caractères de toutes sortes", "Les 12 mots de Hertz"],
    bits: "{bits} bits",
    note: "Les mots de passe inventés par des personnes sont bien plus faciles à deviner que ceux tirés au hasard. C’est pourquoi vos messages dépendent des mots, et non de votre mot de passe.",
    units: { instant: "moins d’une seconde", seconds: "{n} secondes", minutes: "{n} minutes", hours: "{n} heures", days: "{n} jours", years: "{n} ans", powers: "environ 10{power} ans" },
  },
  weight: {
    title: "Ce que coûte un groupe",
    text: "Chaque membre a besoin de sa propre copie de la clé du message. Le texte lui-même n’est chiffré qu’une fois, quelle que soit la taille du groupe.",
    members: "Membres : {count}", total: "Un message de 40 caractères devient {size}.",
    rows: ["Le texte", "Les clés", "La signature et le reste"],
  },
  threats: {
    title: "Et si…", intro: "Aucun système n’arrête tout. Choisissez une situation.",
    gets: "Ce qu’on obtient", not: "Ce qu’on n’obtient pas", act: "Ce que vous pouvez faire",
    cases: [
      { name: "Quelqu’un écoute votre Wi-Fi", gets: "Que vous utilisez ce site, quand, et à peu près combien de données passent.", not: "Vos messages, votre mot de passe, ou à qui vous écrivez.", act: "Rien. HTTPS est toujours actif." },
      { name: "La base de données est volée", gets: "Les noms, les adresses e-mail, qui parle à qui et quand, et les noms des groupes. Aussi les empreintes des mots de passe (bcrypt) et les sauvegardes chiffrées des clés.", not: "Aucun message, fichier ou clé privée.", act: "Changez votre mot de passe. Vos 12 mots restent sûrs." },
      { name: "Quelqu’un a votre mot de passe", gets: "Votre compte : vos amis, vos groupes et votre profil. Cette personne peut aussi repartir avec une nouvelle clé.", not: "Vos anciens messages : il faut vos 12 mots. Et une nouvelle clé alerte tous vos amis.", act: "Activez la connexion en deux étapes dans votre profil : le mot de passe seul ne suffira plus." },
      { name: "On prend votre ordinateur déverrouillé", gets: "Tout ce que vous pouvez lire dans ce navigateur.", not: "Vos 12 mots, si vous ne les gardez pas dessus.", act: "Depuis un autre appareil, ouvrez votre profil et déconnectez l’ordinateur." },
      { name: "Le serveur est piraté", gets: "Ce que contient la base de données. Ensuite, le pirate pourrait vous envoyer une page modifiée qui lit ce que vous tapez.", not: "Les messages déjà rangés, tant que vous n’ouvrez pas la page modifiée.", act: "C’est la limite de tout site chiffré qui tourne dans un navigateur. Une application installée est plus difficile à modifier sans que cela se voie." },
    ],
  },
  around: {
    title: "Autour des messages",
    items: [
      { name: "Sessions", text: "Le cookie de connexion ne peut pas être lu par des scripts, n’est pas envoyé quand un autre site poste un formulaire vers Hertz, et ne voyage qu’en HTTPS. Votre profil montre vos appareils et permet de les déconnecter un par un." },
      { name: "Connexion en deux étapes", text: "Facultative. Une fois activée, la base de données elle-même refuse toute session qui n’a pas passé la deuxième étape." },
      { name: "Mots de passe", text: "10 caractères au moins, gardés sous forme d’empreintes bcrypt. Personne ne peut les lire, nous non plus." },
      { name: "Règles d’accès", text: "Elles sont dans la base de données (row level security) : chaque personne n’obtient que les lignes de ses propres conversations." },
      { name: "Fichiers", text: "Chaque fichier a sa propre clé AES-256, qui voyage dans le message chiffré. Le serveur garde le fichier sans son nom ni son type." },
      { name: "Recherche", text: "Votre navigateur déchiffre vos derniers messages et cherche dedans. Le serveur ne sait jamais ce que vous cherchez." },
    ],
  },
  limits: {
    title: "Ce que Hertz ne fait pas",
    items: [
      "Il ne cache pas qui écrit à qui, quand, ni les noms des groupes.",
      "Il n’a pas de confidentialité persistante : si quelqu’un obtient votre clé privée, il peut aussi lire vos anciens messages, s’il a les enveloppes. Signal change ses clés en permanence pour éviter cela.",
      "Il ne peut pas vous rendre des mots perdus. Vos anciens messages resteraient fermés.",
      "C’est un projet d’étudiants, et aucun expert indépendant ne l’a vérifié. Pour un secret qui met quelqu’un en danger, utilisez Signal.",
    ],
  },
  end: "Le code est public. Vous pouvez vérifier chaque phrase de cette page.", code: "Voir le code",
};

export const content: Record<Lang, Content> = { en, fr };
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ""));

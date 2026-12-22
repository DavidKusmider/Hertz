import type { Lang } from "@/i18n";

/** What a place can hold. closed: useless to whoever finds it. */
export type Thing = "open" | "usable" | "public" | "words" | "backup";
export const PLACES = ["memory", "disk", "server"] as const;
type Stage = { name: string, text: string, code: string, holds: Record<(typeof PLACES)[number], Thing[]> };

/** The same calls as in src/crypto/identity.ts, deviceStore.ts and envelope.ts. */
const CODES = {
  birth: `const rsa = await crypto.subtle.generateKey(
  { name: "RSA-OAEP", modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
  true, ["encrypt", "decrypt"]);
const ec = await crypto.subtle.generateKey(
  { name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);`,
  backup: `const secret = mnemonicToEntropy(words);            // 128 bits
const key = HKDF-SHA-256(secret, salt = account id, info = "hertz key backup");
const backup = AES-256-GCM(key, iv = 12 random bytes,
  { publicKey, rsa: pkcs8, ec: pkcs8 });`,
  move: `decryptKey = await crypto.subtle.importKey("pkcs8", rsa,
  { name: "RSA-OAEP", hash: "SHA-256" }, false, ["decrypt"]);
signKey = await crypto.subtle.importKey("pkcs8", ec,
  { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
indexedDB "hertz" > identities > account id   // false = not extractable`,
  work: `messageKey = await crypto.subtle.decrypt("RSA-OAEP", decryptKey, copyForMe);
signature = await crypto.subtle.sign("ECDSA", signKey, context | iv | data);`,
  device: `key = HKDF-SHA-256(words, account id, "hertz key backup");
{ rsa, ec } = AES-256-GCM.decrypt(key, backup);   // throws if one word is wrong
importKey(..., false, ...)                        // then the same as "It moves in"`,
  end: `indexedDB "hertz" > identities > delete(account id)   // on this device
save_identity(newPublicKey, newBackup)                 // lost words: a new pair`,
};

const en = {
  title: "The life of a private key",
  intro: "Everything in Hertz depends on two private keys per person. This page follows them from the first random bit to the last one, with the real calls, and shows what an attacker finds at each moment.",
  contents: "On this page",
  life: {
    title: "Six moments", intro: "Go through them, and watch which place holds what. A dotted item is useless to whoever finds it.",
    play: "Play", pause: "Pause", next: "Next step", back: "Step back",
    places: { memory: "Memory of the page", disk: "IndexedDB, on this device", server: "Server and database" } as Record<(typeof PLACES)[number], string>,
    empty: "Nothing",
    things: { open: "Private keys, readable", usable: "Private keys, usable only", public: "Public keys", words: "12 words", backup: "Closed backup" } as Record<Thing, string>,
    stages: [
      { name: "Birth", text: "The browser draws the random numbers itself (its generator is fed by the operating system). For less than a second the keys can be exported, because the backup needs them. Only the memory of this page holds them.", code: CODES.birth, holds: { memory: ["open", "words"], disk: [], server: [] } },
      { name: "The backup is closed", text: "The 12 words become an AES key, and that key encrypts both private keys. The result can go to the server: without the words it is noise.", code: CODES.backup, holds: { memory: ["open", "words", "backup"], disk: [], server: ["public", "backup"] } },
      { name: "It moves in", text: "The private keys are imported again, this time as not extractable. IndexedDB can store such keys as they are. The readable copies are dropped, and the browser frees them.", code: CODES.move, holds: { memory: ["usable"], disk: ["usable", "public"], server: ["public", "backup"] } },
      { name: "It works", text: "At each visit the page takes the two keys out of IndexedDB. It hands them to Web Crypto, which computes and gives back a result. The page never sees the key itself.", code: CODES.work, holds: { memory: ["usable"], disk: ["usable", "public"], server: ["public", "backup"] } },
      { name: "Another device", text: "The new browser downloads the backup after the sign-in, and the person types the words. AES-GCM refuses a wrong key, so there is no need to store anything that would help to check guesses.", code: CODES.device, holds: { memory: ["open", "words", "backup"], disk: [], server: ["public", "backup"] } },
      { name: "The end", text: "“Log out and remove the key” deletes it from the device. If the words are lost, a new pair replaces the old one: the earlier messages stay closed, and all friends see that the signal has changed.", code: CODES.end, holds: { memory: [], disk: [], server: ["public", "backup"] } },
    ] as Stage[],
  },
  lab: {
    title: "Try to steal one", intro: "This makes a real key in your browser, in the same way as Hertz. Then ask the browser to give it to you.",
    make: "Make a private key", working: "Making it…", again: "Make another one",
    look: "Look at it", take: "Copy it out", use: "Use it",
    looked: "This is all that a script can learn about the key: its kind, not its value.",
    taken: "The browser refuses. This is its own answer:", surprise: "This browser gave the key. Do not use Hertz with it.",
    used: "The key opened a small envelope made for it: “{text}”. A script can do this as long as it runs in the page, but it leaves without the key.",
    secret: "Only the key opens me", failed: "This browser cannot encrypt here. Open the page over HTTPS.",
  },
  meaning: {
    title: "What “not extractable” protects, and what it does not",
    items: [
      ["A hostile script in the page", "It could use the keys while the page is open, and read what is on the screen. It cannot take the keys away to read messages later or elsewhere. The Content Security Policy is there to keep such a script out."],
      ["Somebody who copies the browser profile", "The promise is made by the browser to web pages, not to the owner of the disk. Browsers keep these keys in the profile folder, in general without a password of their own. An encrypted disk and a locked session protect them."],
      ["An extension of the browser", "One that may read all pages can do what a hostile script does. Hertz cannot stop it."],
      ["The server", "It never receives the keys in a readable form. But it delivers the code of the page: see “Known weak points” on the next page."],
      ["Another site in the same browser", "IndexedDB belongs to one origin: the protocol, the name and the port together. Other sites have no access."],
      ["Private windows, or “clear the data”", "The browser deletes IndexedDB. This is normal: the 12 words bring the keys back."],
    ] as [string, string][],
  },
  secrets: {
    title: "Where every secret lives",
    intro: "The private keys are not the only secrets. These are all of them, with the ones of the server.",
    head: ["Secret", "Made by", "Kept", "Stops working"],
    rows: [
      ["RSA and ECDSA private keys", "Your browser", "IndexedDB, not extractable", "When you remove or replace them"],
      ["12 words", "Your browser, 128 random bits", "On your paper. Hertz never stores them", "When you make a new key"],
      ["Key of the backup", "HKDF, from the words", "Nowhere, computed when needed", "At once"],
      ["Key of a message", "The browser of the author", "In the envelope, closed once for each member", "When the message is deleted"],
      ["Key of a file or a voice message", "The browser of the author", "Inside the encrypted message", "When the message is deleted"],
      ["Session", "Supabase: a token signed for one hour, and another one to renew it", "Cookie in the browser. The database holds the renewal token as it is", "At the sign-out, or after 30 days without a visit"],
      ["Password", "You", "bcrypt hash in the database", "When you change it"],
      ["Secret of the authenticator app", "Supabase, at random", "Your phone, and the database", "When you turn it off"],
      ["Link of an email", "Supabase, at random", "In the email, only a hash in the database", "After one click, or one hour"],
      ["Secret key of Supabase", "Supabase", "The .env file of the server, never the browser", "When you delete it in the dashboard"],
      ["APP_SECRET", "The person who installs Hertz", "The .env file of the server, never the database", "Never: it must stay the same"],
    ],
  },
  trouble: {
    title: "When something goes wrong",
    head: ["What happened", "What the attacker can do", "What to do"],
    rows: [
      ["The password was stolen", "Open the account and download the closed backup. No message can be read.", "Change it, sign the other devices out, turn on two-factor sign-in."],
      ["The 12 words were stolen", "Nothing alone. With the password too: read everything, past and future.", "Change the password. Then remove the key and choose “I lost my words”: a new pair is made."],
      ["The device was stolen, unlocked", "Read and write in your name in that browser.", "Sign it out from another device. If its disk was not encrypted, make a new key."],
      ["The words were lost", "Nothing.", "A device that still has the key keeps working. Otherwise, a new key: the earlier messages stay closed."],
      ["A friend’s key changed", "Perhaps nothing: a new key is also what somebody gets who lost their words.", "Compare the signal on a call before you write something private."],
    ],
  },
  end: "The three files to read are src/crypto/identity.ts, src/crypto/envelope.ts and src/crypto/deviceStore.ts.", code: "Read the code",
};
export type Keys = typeof en;

const fr: Keys = {
  title: "La vie d’une clé privée",
  intro: "Tout dans Hertz dépend de deux clés privées par personne. Cette page les suit du premier bit aléatoire au dernier, avec les vrais appels, et montre ce qu’un attaquant trouve à chaque moment.",
  contents: "Sur cette page",
  life: {
    title: "Six moments", intro: "Parcourez-les et regardez quel endroit contient quoi. Un élément en pointillés est inutile à celui qui le trouve.",
    play: "Lancer", pause: "Pause", next: "Étape suivante", back: "Étape précédente",
    places: { memory: "Mémoire de la page", disk: "IndexedDB, sur cet appareil", server: "Serveur et base de données" },
    empty: "Rien",
    things: { open: "Clés privées, lisibles", usable: "Clés privées, utilisables seulement", public: "Clés publiques", words: "12 mots", backup: "Sauvegarde fermée" },
    stages: [
      { name: "Naissance", text: "Le navigateur tire lui-même les nombres aléatoires (son générateur est alimenté par le système). Pendant moins d’une seconde, les clés sont exportables, car la sauvegarde en a besoin. Seule la mémoire de cette page les contient.", code: CODES.birth, holds: en.life.stages[0].holds },
      { name: "La sauvegarde est fermée", text: "Les 12 mots deviennent une clé AES, et cette clé chiffre les deux clés privées. Le résultat peut aller sur le serveur : sans les mots, c’est du bruit.", code: CODES.backup, holds: en.life.stages[1].holds },
      { name: "Elle s’installe", text: "Les clés privées sont importées à nouveau, cette fois comme non extractibles. IndexedDB peut garder de telles clés telles quelles. Les copies lisibles sont abandonnées, et le navigateur les libère.", code: CODES.move, holds: en.life.stages[2].holds },
      { name: "Elle travaille", text: "À chaque visite, la page sort les deux clés d’IndexedDB. Elle les confie à Web Crypto, qui calcule et rend un résultat. La page ne voit jamais la clé elle-même.", code: CODES.work, holds: en.life.stages[3].holds },
      { name: "Un autre appareil", text: "Le nouveau navigateur télécharge la sauvegarde après la connexion, et la personne tape les mots. AES-GCM refuse une mauvaise clé : il n’y a donc rien à stocker qui aiderait à vérifier des essais.", code: CODES.device, holds: en.life.stages[4].holds },
      { name: "La fin", text: "« Se déconnecter et retirer la clé » la supprime de l’appareil. Si les mots sont perdus, une nouvelle paire remplace l’ancienne : les anciens messages restent fermés, et tous les amis voient que le signal a changé.", code: CODES.end, holds: en.life.stages[5].holds },
    ],
  },
  lab: {
    title: "Essayez d’en voler une", intro: "Ceci crée une vraie clé dans votre navigateur, de la même manière que Hertz. Demandez ensuite au navigateur de vous la donner.",
    make: "Créer une clé privée", working: "Création…", again: "En créer une autre",
    look: "La regarder", take: "La copier", use: "L’utiliser",
    looked: "C’est tout ce qu’un script peut apprendre sur la clé : son genre, pas sa valeur.",
    taken: "Le navigateur refuse. Voici sa propre réponse :", surprise: "Ce navigateur a donné la clé. N’utilisez pas Hertz avec lui.",
    used: "La clé a ouvert une petite enveloppe faite pour elle : « {text} ». Un script peut le faire tant qu’il tourne dans la page, mais il repart sans la clé.",
    secret: "Seule la clé m’ouvre", failed: "Ce navigateur ne peut pas chiffrer ici. Ouvrez la page en HTTPS.",
  },
  meaning: {
    title: "Ce que « non extractible » protège, et ce que cela ne protège pas",
    items: [
      ["Un script hostile dans la page", "Il pourrait utiliser les clés tant que la page est ouverte, et lire ce qui est à l’écran. Il ne peut pas emporter les clés pour lire des messages plus tard ou ailleurs. La Content Security Policy est là pour garder un tel script dehors."],
      ["Quelqu’un qui copie le profil du navigateur", "La promesse est faite par le navigateur aux pages web, pas au propriétaire du disque. Les navigateurs gardent ces clés dans le dossier du profil, en général sans mot de passe propre. Un disque chiffré et une session verrouillée les protègent."],
      ["Une extension du navigateur", "Si elle peut lire toutes les pages, elle peut faire ce que fait un script hostile. Hertz ne peut pas l’arrêter."],
      ["Le serveur", "Il ne reçoit jamais les clés sous une forme lisible. Mais c’est lui qui livre le code de la page : voir « Points faibles connus » à la page suivante."],
      ["Un autre site dans le même navigateur", "IndexedDB appartient à une origine : le protocole, le nom et le port ensemble. Les autres sites n’y ont pas accès."],
      ["Fenêtres privées, ou « effacer les données »", "Le navigateur supprime IndexedDB. C’est normal : les 12 mots font revenir les clés."],
    ],
  },
  secrets: {
    title: "Où vit chaque secret",
    intro: "Les clés privées ne sont pas les seuls secrets. Les voici tous, avec ceux du serveur.",
    head: ["Secret", "Créé par", "Gardé", "Ne marche plus"],
    rows: [
      ["Clés privées RSA et ECDSA", "Votre navigateur", "IndexedDB, non extractibles", "Quand vous les retirez ou les remplacez"],
      ["12 mots", "Votre navigateur, 128 bits aléatoires", "Sur votre papier. Hertz ne les garde jamais", "Quand vous créez une nouvelle clé"],
      ["Clé de la sauvegarde", "HKDF, à partir des mots", "Nulle part, calculée au besoin", "Aussitôt"],
      ["Clé d’un message", "Le navigateur de l’auteur", "Dans l’enveloppe, fermée une fois par membre", "Quand le message est supprimé"],
      ["Clé d’un fichier ou d’un message vocal", "Le navigateur de l’auteur", "Dans le message chiffré", "Quand le message est supprimé"],
      ["Session", "Supabase : un jeton signé pour une heure, et un autre pour le renouveler", "Cookie dans le navigateur. La base garde le jeton de renouvellement tel quel", "À la déconnexion, ou après 30 jours sans visite"],
      ["Mot de passe", "Vous", "Empreinte bcrypt dans la base", "Quand vous le changez"],
      ["Secret de l’application d’authentification", "Supabase, au hasard", "Votre téléphone, et la base", "Quand vous la désactivez"],
      ["Lien d’un e-mail", "Supabase, au hasard", "Dans l’e-mail, une empreinte seulement dans la base", "Après un clic, ou une heure"],
      ["Clé secrète de Supabase", "Supabase", "Le fichier .env du serveur, jamais le navigateur", "Quand vous la supprimez dans le tableau de bord"],
      ["APP_SECRET", "La personne qui installe Hertz", "Le fichier .env du serveur, jamais la base", "Jamais : il doit rester le même"],
    ],
  },
  trouble: {
    title: "Quand quelque chose tourne mal",
    head: ["Ce qui s’est passé", "Ce que l’attaquant peut faire", "Que faire"],
    rows: [
      ["Le mot de passe a été volé", "Ouvrir le compte et télécharger la sauvegarde fermée. Aucun message n’est lisible.", "Le changer, déconnecter les autres appareils, activer la connexion en deux étapes."],
      ["Les 12 mots ont été volés", "Rien à eux seuls. Avec le mot de passe en plus : tout lire, passé et futur.", "Changer le mot de passe. Puis retirer la clé et choisir « J’ai perdu mes mots » : une nouvelle paire est créée."],
      ["L’appareil a été volé, déverrouillé", "Lire et écrire en votre nom dans ce navigateur.", "Le déconnecter depuis un autre appareil. Si son disque n’était pas chiffré, créer une nouvelle clé."],
      ["Les mots sont perdus", "Rien.", "Un appareil qui a encore la clé continue de marcher. Sinon, une nouvelle clé : les anciens messages restent fermés."],
      ["La clé d’un ami a changé", "Peut-être rien : c’est aussi ce qui arrive à quelqu’un qui a perdu ses mots.", "Comparez le signal au téléphone avant d’écrire quelque chose de privé."],
    ],
  },
  end: "Les trois fichiers à lire sont src/crypto/identity.ts, src/crypto/envelope.ts et src/crypto/deviceStore.ts.", code: "Lire le code",
};
export const keys: Record<Lang, Keys> = { en, fr };

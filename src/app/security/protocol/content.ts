import type { Lang } from "@/i18n";

type Rows = string[][];

/** The names are those of src/crypto/envelope.ts. */
const NOTATION = `seal(text, group, author)
  K   ← random(256)
  iv  ← random(96)
  ad  ← "message:" + group + ":" + author
  C   ← AES-256-GCM(K, iv, text, ad)  // + tag of 16 bytes
  for each member m:  W[m] ← RSA-OAEP-SHA-256(PK_rsa[m], K)
  S   ← ECDSA-P256-SHA-256(SK_ec[author], ad + "|" + iv + "|" + C)
  → { v: 3, iv, data: C, keys: W, sig: S }

open(envelope, me, author)
  K    ← RSA-OAEP⁻¹(SK_rsa[me], envelope.keys[me])  // fails: not for me
  text ← AES-256-GCM⁻¹(K, iv, data, ad)  // fails: changed or moved
  verified ← ECDSA.verify(PK_ec[author], S, ad | iv | C)  // false: a warning is shown`;

const en = {
  title: "The protocol, without curtains",
  intro: "For people who test systems for a living, or want to. The libraries, the exact format, what the server does with its own secrets, and the weak points that we know.",
  contents: "On this page",
  libraries: {
    title: "Which code encrypts",
    intro: "Hertz invents no algorithm. In the browser, almost everything is Web Crypto, the native code of the browser itself. Hertz only puts the pieces together, in about 200 lines.",
    head: ["Library", "Version", "Runs in", "Its job"],
    native: "built in",
    rows: [
      ["Web Crypto (crypto.subtle)", "", "Browser", "AES-256-GCM, RSA-OAEP, ECDSA, HKDF, and all random numbers"],
      ["@noble/hashes", "@noble/hashes", "Browser", "SHA-256 of a public key, to draw its signal at once. Audited, without dependencies"],
      ["@scure/bip39", "@scure/bip39", "Browser", "128 bits to 12 words and back, with the checksum. Audited"],
      ["node:crypto (OpenSSL)", "", "Server", "HMAC and SHA-256, for the token of the forms and the password of the database role"],
      ["@supabase/ssr and supabase-js", "@supabase/supabase-js", "Server", "Speak to Supabase Auth and Storage. The browser never does"],
      ["pg", "pg", "Server", "Speaks to PostgreSQL. Values always travel apart from the query, never inside it"],
      ["socket.io", "socket.io", "Both", "Live updates. It carries envelopes and never opens them"],
      ["Caddy", "2", "Proxy", "TLS 1.2 and 1.3, certificates"],
    ] as Rows,
  },
  steps: { title: "Seal and open, in a few lines", intro: "This is the whole life of a message. The arrow means “becomes”, SK is a private key and PK a public one.", code: NOTATION },
  envelope: {
    title: "The envelope, field by field",
    intro: "It is JSON, with base64 for the bytes. The sizes are before base64, which adds one third.",
    head: ["Field", "Size", "Content"],
    rows: [
      ["v", "1", "Version of the format. Anything but 3 is refused"],
      ["iv", "12 bytes", "Nonce of AES-GCM. The key is new each time, so it can never be used twice with the same key"],
      ["data", "Text + 16 bytes", "The encrypted body and its tag. The body is JSON: text, answered message, file, “forwarded”"],
      ["keys", "384 bytes for each member", "The message key, closed with the RSA key of that person"],
      ["sig", "64 bytes", "Signature of the context, the nonce and the encrypted data"],
    ] as Rows,
    more: [
      ["Additional data", "“message:<group>:<author>” enters the encryption without being written in the envelope. In another group, or under another name, the tag no longer matches."],
      ["Reactions", "The same format, with “reaction:<message>:<author>”. A heart cannot be moved to another message."],
      ["Files and voice", "AES-256-GCM with a key of their own. Key and nonce are in the encrypted body, so the server holds bytes without a name or a type. It does see the size."],
      ["Public key", "“v3.<RSA>.<EC>”, both as SPKI in base64. Its SHA-256 is the signal that friends compare."],
    ] as [string, string][],
  },
  server: {
    title: "What the server does with its own secrets",
    items: [
      ["Passwords", "Supabase Auth keeps a bcrypt hash, cost 10, with 128 bits of salt. bcrypt ignores what follows 72 bytes, so longer passwords are refused."],
      ["Sessions", "Supabase signs a JWT for one hour (ES256), with a token to renew it. Both stay in __Host- cookies that no script can read. For each request, the server checks the signature, then the database checks that the session still exists: a sign-out works at once, everywhere."],
      ["Two-factor codes", "TOTP (RFC 6238) with a window of one period on each side. A code works once. Supabase Auth keeps the secret and checks the code."],
      ["Links of the emails", "Made by Supabase Auth, kept as a hash, valid for one hour and one click. A new link cancels the earlier one."],
      ["Google, GitHub, LinkedIn, Facebook", "Supabase Auth speaks to the service, with its keys and a “state”. It then sends your browser back with a code, which only works with the PKCE verifier in your cookies."],
      ["Database", "The site signs in with a role that, alone, cannot read any message. For each request it takes a second role, for one person and one transaction, and row level security filters every table."],
    ] as [string, string][],
  },
  threats: {
    title: "The threat model",
    intro: "Who could attack, how far they get, and what stops them.",
    head: ["Attacker", "Can", "Cannot", "Because of"],
    rows: [
      ["Somebody on the network", "See that you use Hertz, and when", "Read or change anything", "TLS, HSTS"],
      ["Another user", "Find your name, send a request, add you to a group", "Read your other conversations, your email address or your devices", "Row level security"],
      ["A member of the group", "Copy or photograph everything", "Write in the name of somebody else", "ECDSA signatures"],
      ["A former member", "Keep what they have already read", "Fetch or open new messages", "Rules, and no key made for them"],
      ["A thief of the database", "Read names, addresses, dates, who talks to whom", "Read a message or a file, use the link of an email", "Envelopes. But the renewal tokens of the sessions are in the database as they are, so a thief could open accounts until these are signed out"],
      ["An administrator who only watches, here or at Supabase", "The same, live", "Read a message", "No private key on the server"],
      ["An administrator who attacks", "Change the code of the page, give a false public key", "Do it to friends who compare their signals, for the false key", "See the weak points below"],
    ] as Rows,
  },
  weak: {
    title: "Known weak points",
    intro: "A serious system says what it does not do. An audit would find these, so here they are.",
    items: [
      ["The page comes from the server", "Whoever controls the server can deliver a page that steals the text. Every web application has this limit. A signed desktop or mobile application would reduce it."],
      ["No forward secrecy", "The RSA key does not change. Somebody who gets it can open every envelope that they have recorded. X25519 with the Double Ratchet would solve it, and would make the history harder to move."],
      ["Trust at the first contact", "The server gives the public keys. It could give a false one to somebody new. Comparing the signal reveals it, but only if people do it. A public log of keys (key transparency) would be better."],
      ["The list of keys is not signed", "The signature covers the context, the nonce and the text, not “keys”. The server could remove the copy of one member, who then sees “not encrypted for this device”. It cannot add a reader."],
      ["Order and repetition", "The server could hold a message back, change the order, show the same envelope twice in the same group, or bring back the text from before an edit. No number inside the envelope reveals it today."],
      ["Metadata", "Who, with whom, when, how long, how large. Hiding this needs another architecture."],
      ["Not against quantum computers", "RSA and ECDSA would fall to a large one, AES-256 would not. Recorded envelopes could be opened one day. ML-KEM is the likely answer."],
      ["One process", "The limits against guessing are in memory. They start again after a restart, and two servers would not share them."],
    ] as [string, string][],
  },
  check: {
    title: "Check it yourself",
    intro: "Sign in, open the tools of your browser (F12), and paste these in the console of your own Hertz.",
    items: [
      { name: "Your private keys, as a script sees them", code: `const db = await new Promise((ok) => { const r = indexedDB.open("hertz"); r.onsuccess = () => ok(r.result); });
const all = await new Promise((ok) => { const r = db.transaction("identities").objectStore("identities").getAll(); r.onsuccess = () => ok(r.result); });
all[0].decryptKey.extractable                       // false
await crypto.subtle.exportKey("pkcs8", all[0].decryptKey)   // InvalidAccessError` },
      { name: "What the server really has", code: `// Open a conversation first: its number is in the address.
const group = location.pathname.split("/").pop();
const messages = await (await fetch("/api/messages?group=" + group)).json();
JSON.parse(messages[0].content)                     // { v: 3, iv, data, keys, sig }` },
      { name: "The headers and the cookies", code: `curl -skI https://localhost/login` },
      { name: "The rules, in the database", code: `-- In the SQL Editor of the Supabase dashboard
select tablename, policyname, qual from pg_policies where schemaname = 'public';` },
    ],
  },
  source: {
    title: "Where to read it",
    head: ["File", "Content"],
    rows: [
      ["src/crypto/identity.ts", "Key pairs, 12 words, backup"],
      ["src/crypto/envelope.ts", "Seal, open, files, signal"],
      ["src/crypto/deviceStore.ts", "IndexedDB"],
      ["src/server/core/", "Database, sessions, and the way to Supabase"],
      ["src/server/oauth.ts", "Sign-in with other services"],
      ["src/proxy.ts", "Content Security Policy, origin check"],
      ["database/migrations/", "Tables, roles and rules"],
      ["tests/e2e.mjs", "The attacks that are tried before each version"],
    ] as Rows,
  },
  end: "Did you find something that is not on this page? Open an issue, or write to the authors if it is serious.", code: "Read the code",
};
export type Protocol = typeof en;

const fr: Protocol = {
  title: "Le protocole, sans rideau",
  intro: "Pour les personnes dont le métier est de tester des systèmes, ou qui en ont envie. Les bibliothèques, le format exact, ce que le serveur fait de ses propres secrets, et les points faibles que nous connaissons.",
  contents: "Sur cette page",
  libraries: {
    title: "Quel code chiffre",
    intro: "Hertz n’invente aucun algorithme. Dans le navigateur, presque tout est Web Crypto, le code natif du navigateur lui-même. Hertz ne fait qu’assembler les pièces, en environ 200 lignes.",
    head: ["Bibliothèque", "Version", "Tourne dans", "Son rôle"],
    native: "intégré",
    rows: [
      ["Web Crypto (crypto.subtle)", "", "Navigateur", "AES-256-GCM, RSA-OAEP, ECDSA, HKDF, et tous les nombres aléatoires"],
      ["@noble/hashes", "@noble/hashes", "Navigateur", "SHA-256 d’une clé publique, pour dessiner aussitôt son signal. Auditée, sans dépendance"],
      ["@scure/bip39", "@scure/bip39", "Navigateur", "128 bits en 12 mots et retour, avec la somme de contrôle. Auditée"],
      ["node:crypto (OpenSSL)", "", "Serveur", "HMAC et SHA-256, pour le jeton des formulaires et le mot de passe du rôle de la base"],
      ["@supabase/ssr et supabase-js", "@supabase/supabase-js", "Serveur", "Parlent à Supabase Auth et Storage. Le navigateur, jamais"],
      ["pg", "pg", "Serveur", "Parle à PostgreSQL. Les valeurs voyagent toujours à part de la requête, jamais dedans"],
      ["socket.io", "socket.io", "Les deux", "Les mises à jour en direct. Elle transporte des enveloppes et ne les ouvre jamais"],
      ["Caddy", "2", "Proxy", "TLS 1.2 et 1.3, certificats"],
    ],
  },
  steps: { title: "Fermer et ouvrir, en quelques lignes", intro: "Voici toute la vie d’un message. La flèche veut dire « devient », SK est une clé privée et PK une clé publique.", code: NOTATION },
  envelope: {
    title: "L’enveloppe, champ par champ",
    intro: "C’est du JSON, avec du base64 pour les octets. Les tailles sont données avant le base64, qui ajoute un tiers.",
    head: ["Champ", "Taille", "Contenu"],
    rows: [
      ["v", "1", "Version du format. Tout sauf 3 est refusé"],
      ["iv", "12 octets", "Nonce d’AES-GCM. La clé est nouvelle à chaque fois : il ne sert donc jamais deux fois avec la même clé"],
      ["data", "Texte + 16 octets", "Le corps chiffré et son étiquette. Le corps est du JSON : texte, message auquel on répond, fichier, « transféré »"],
      ["keys", "384 octets par membre", "La clé du message, fermée avec la clé RSA de cette personne"],
      ["sig", "64 octets", "Signature du contexte, du nonce et des données chiffrées"],
    ],
    more: [
      ["Données additionnelles", "« message:<groupe>:<auteur> » entre dans le chiffrement sans être écrit dans l’enveloppe. Dans un autre groupe, ou sous un autre nom, l’étiquette ne correspond plus."],
      ["Réactions", "Le même format, avec « reaction:<message>:<auteur> ». Un cœur ne peut pas être déplacé vers un autre message."],
      ["Fichiers et voix", "AES-256-GCM avec leur propre clé. Clé et nonce sont dans le corps chiffré : le serveur garde des octets sans nom ni type. Il en voit la taille."],
      ["Clé publique", "« v3.<RSA>.<EC> », les deux en SPKI et en base64. Son SHA-256 est le signal que les amis comparent."],
    ],
  },
  server: {
    title: "Ce que le serveur fait de ses propres secrets",
    items: [
      ["Mots de passe", "Supabase Auth garde une empreinte bcrypt, coût 10, avec 128 bits de sel. bcrypt ignore ce qui suit 72 octets : les mots de passe plus longs sont donc refusés."],
      ["Sessions", "Supabase signe un JWT pour une heure (ES256), avec un jeton pour le renouveler. Les deux restent dans des cookies __Host- qu’aucun script ne peut lire. À chaque requête, le serveur vérifie la signature, puis la base vérifie que la session existe encore : une déconnexion marche aussitôt, partout."],
      ["Codes en deux étapes", "TOTP (RFC 6238) avec une période de marge de chaque côté. Un code marche une seule fois. Supabase Auth garde le secret et vérifie le code."],
      ["Liens des e-mails", "Créés par Supabase Auth, gardés sous forme d’empreinte, valables une heure et un clic. Un nouveau lien annule le précédent."],
      ["Google, GitHub, LinkedIn, Facebook", "Supabase Auth parle au service, avec ses clés et un « state ». Il renvoie ensuite votre navigateur avec un code, qui ne marche qu’avec le vérificateur PKCE de vos cookies."],
      ["Base de données", "Le site se connecte avec un rôle qui, seul, ne peut lire aucun message. Pour chaque requête il en prend un deuxième, pour une personne et une transaction, et la sécurité par ligne filtre chaque table."],
    ],
  },
  threats: {
    title: "Le modèle de menace",
    intro: "Qui pourrait attaquer, jusqu’où, et ce qui l’arrête.",
    head: ["Attaquant", "Peut", "Ne peut pas", "Grâce à"],
    rows: [
      ["Quelqu’un sur le réseau", "Voir que vous utilisez Hertz, et quand", "Lire ou changer quoi que ce soit", "TLS, HSTS"],
      ["Un autre utilisateur", "Trouver votre nom, envoyer une demande, vous ajouter à un groupe", "Lire vos autres conversations, votre adresse e-mail ou vos appareils", "Sécurité par ligne"],
      ["Un membre du groupe", "Tout copier ou photographier", "Écrire au nom de quelqu’un d’autre", "Signatures ECDSA"],
      ["Un ancien membre", "Garder ce qu’il a déjà lu", "Récupérer ou ouvrir de nouveaux messages", "Les règles, et aucune clé faite pour lui"],
      ["Un voleur de la base", "Lire les noms, adresses, dates, qui parle à qui", "Lire un message ou un fichier, utiliser le lien d’un e-mail", "Enveloppes. Mais les jetons de renouvellement des sessions sont tels quels dans la base : un voleur pourrait ouvrir des comptes jusqu’à leur déconnexion"],
      ["Un administrateur qui observe seulement, ici ou chez Supabase", "La même chose, en direct", "Lire un message", "Aucune clé privée sur le serveur"],
      ["Un administrateur qui attaque", "Changer le code de la page, donner une fausse clé publique", "Le faire à des amis qui comparent leurs signaux, pour la fausse clé", "Voir les points faibles ci-dessous"],
    ],
  },
  weak: {
    title: "Points faibles connus",
    intro: "Un système sérieux dit ce qu’il ne fait pas. Un audit trouverait ceux-ci, alors les voici.",
    items: [
      ["La page vient du serveur", "Celui qui contrôle le serveur peut livrer une page qui vole le texte. Toute application web a cette limite. Une application signée, sur ordinateur ou téléphone, la réduirait."],
      ["Pas de confidentialité persistante", "La clé RSA ne change pas. Celui qui l’obtient peut ouvrir toutes les enveloppes qu’il a enregistrées. X25519 avec le Double Ratchet résoudrait cela, et rendrait l’historique plus difficile à déplacer."],
      ["Confiance au premier contact", "Le serveur donne les clés publiques. Il pourrait en donner une fausse à un nouveau venu. Comparer le signal le révèle, mais seulement si on le fait. Un registre public des clés (key transparency) serait mieux."],
      ["La liste des clés n’est pas signée", "La signature couvre le contexte, le nonce et le texte, pas « keys ». Le serveur pourrait retirer la copie d’un membre, qui verrait alors « non chiffré pour cet appareil ». Il ne peut pas ajouter un lecteur."],
      ["Ordre et répétition", "Le serveur pourrait retenir un message, changer l’ordre, montrer deux fois la même enveloppe dans le même groupe, ou remettre le texte d’avant une modification. Aucun numéro dans l’enveloppe ne le révèle aujourd’hui."],
      ["Métadonnées", "Qui, avec qui, quand, combien de temps, quelle taille. Les cacher demande une autre architecture."],
      ["Pas contre les ordinateurs quantiques", "RSA et ECDSA tomberaient face à un grand modèle, pas AES-256. Des enveloppes enregistrées pourraient être ouvertes un jour. ML-KEM est la réponse probable."],
      ["Un seul processus", "Les limites contre les essais sont en mémoire. Elles repartent de zéro après un redémarrage, et deux serveurs ne les partageraient pas."],
    ],
  },
  check: {
    title: "Vérifiez vous-même",
    intro: "Connectez-vous, ouvrez les outils de votre navigateur (F12) et collez ceci dans la console de votre propre Hertz.",
    items: en.check.items.map((item, index) => ({ ...item, name: ["Vos clés privées, vues par un script", "Ce que le serveur possède vraiment", "Les en-têtes et les cookies", "Les règles, dans la base de données"][index] })),
  },
  source: {
    title: "Où le lire",
    head: ["Fichier", "Contenu"],
    rows: [
      ["src/crypto/identity.ts", "Paires de clés, 12 mots, sauvegarde"],
      ["src/crypto/envelope.ts", "Fermer, ouvrir, fichiers, signal"],
      ["src/crypto/deviceStore.ts", "IndexedDB"],
      ["src/server/core/", "Base de données, sessions, et le chemin vers Supabase"],
      ["src/server/oauth.ts", "Connexion avec d’autres services"],
      ["src/proxy.ts", "Content Security Policy, contrôle de l’origine"],
      ["database/migrations/", "Tables, rôles et règles"],
      ["tests/e2e.mjs", "Les attaques essayées avant chaque version"],
    ],
  },
  end: "Vous avez trouvé quelque chose qui n’est pas sur cette page ? Ouvrez une issue, ou écrivez aux auteurs si c’est grave.", code: "Lire le code",
};
export const protocol: Record<Lang, Protocol> = { en, fr };

import type { Lang } from "@/i18n";
import type { FlowTexts } from "../Flows";

const SOURCES: [string, string][] = [
  ["Signal: X3DH, PQXDH, Double Ratchet", "https://signal.org/docs/"],
  ["Signal: Protocol and Post-Quantum Ratchets", "https://signal.org/blog/spqr/"],
  ["WhatsApp: Security Whitepaper (PDF)", "https://www.whatsapp.com/security/WhatsApp-Security-Whitepaper.pdf"],
];

const en = {
  title: "How Signal and WhatsApp do it",
  intro: "Both use the Signal Protocol. Its keys change with every message, so that a stolen key opens almost nothing. Here are its three parts, and what Hertz does in another way.",
  contents: "On this page",
  flows: {
    title: "The first message, and groups", intro: "Bob can be asleep with his phone off. Ada still finds a common secret with him, because he has left keys in advance.",
    play: "Play", pause: "Pause", next: "Next step", again: "Start again",
    lanes: { ada: "Ada", server: "Their server", bob: "Bob" },
    list: [
      { name: "First contact (X3DH)", steps: [
        ["bob", "server", "Bob leaves public keys, long before", "An identity key for ever, a signed key for a few days, and a pile of keys that serve once. Signal adds ML-KEM keys."],
        ["ada", "server", "Ada asks for Bob", "She wants to write to him for the first time."],
        ["server", "ada", "One set of his keys", "The server gives each key of the pile only once. It checks nothing: Ada verifies Bob’s signature herself."],
        ["ada", "ada", "Three or four Diffie-Hellman", "She mixes her own keys with those of Bob. HKDF turns the results into one secret. Signal also mixes in ML-KEM: this version is called PQXDH."],
        ["ada", "bob", "The first message", "With Ada’s public keys next to it. The server passes on what it cannot read."],
        ["bob", "bob", "Bob wakes up, and computes the same", "Then he deletes the key that serves once. Nobody can ever compute this secret again, not even he."],
      ] },
      { name: "Group (Sender Keys)", steps: [
        ["ada", "ada", "Ada makes a key for this group", "A sender key: she will use it to write, the others to read her."],
        ["ada", "bob", "She gives it to each member", "One by one, inside the encrypted chats that she already has with them."],
        ["ada", "server", "One message, encrypted once", "It does not matter if the group has 5 or 500 members."],
        ["server", "bob", "The server makes the copies", "Every member opens it with Ada’s sender key, which then moves one step forward."],
        ["ada", "ada", "Somebody leaves the group", "Everybody throws the sender keys away and makes new ones. The person who left cannot read on."],
      ] },
    ] as FlowTexts["list"],
  },
  ratchet: {
    title: "The Double Ratchet: keys that only turn forward",
    intro: "Write as Ada or Bob. Each message gets its own key, and the key before is deleted. Each time the other person answers, a new Diffie-Hellman secret starts a new chain. Then steal Bob’s phone, and see how little it opens.",
    ada: "Ada writes", bob: "Bob writes", steal: "Steal Bob’s keys now", again: "Start again",
    chain: "Chain {n}: {name} writes", fresh: "new Diffie-Hellman secret", key: "Message key", stolen: "Bob’s keys are copied here",
    closed: "Closed", open: "Readable by the thief", healed: "Closed again",
    status: {
      calm: "{count} messages, {count} different keys. The used ones no longer exist.",
      stolen: "The earlier messages stay closed: their keys are gone. This is forward secrecy. Now let them write on.",
      leaking: "The thief reads along: {open} of {count} messages. Let Ada and Bob both answer.",
      healed: "Bob has made a new secret that the thief does not know. The conversation has healed: {open} of {count} messages were readable.",
    },
    note: "The chain is computed for real, with HKDF and HMAC-SHA-256. Only the Diffie-Hellman secrets are invented here. The thief copies the keys and then only listens: who holds the unlocked phone itself also reads the history on its screen.",
  },
  compare: {
    title: "Hertz, Signal and WhatsApp side by side",
    head: ["", "Hertz", "Signal", "WhatsApp"],
    rows: [
      ["Protocol", "Hybrid RSA and AES, like PGP", "Signal Protocol", "Signal Protocol"],
      ["Key of a message", "Random, closed for each member", "From the Double Ratchet", "From the Double Ratchet"],
      ["Encryption of the text", "AES-256-GCM", "AES-256-CBC and HMAC-SHA-256", "AES-256-CBC and HMAC-SHA-256"],
      ["A private key is stolen", "Earlier messages can be opened", "Earlier messages stay closed", "Earlier messages stay closed"],
      ["Groups", "One envelope with a key for each member", "Sender Keys", "Sender Keys"],
      ["Check a person", "Compare a signal", "Compare a safety number, or scan it", "Compare 60 digits, or scan a code"],
      ["Against quantum computers", "No", "Yes: PQXDH (2023) and SPQR (2025)", "Not in its white paper of 2023"],
      ["New device", "12 words bring the whole history back", "Linked with a code, or a backup", "Linked with a code, or a backup"],
      ["To sign up", "Email address", "Phone number", "Phone number"],
      ["Code of the application", "Public", "Public", "Private"],
      ["Who writes to whom", "The server knows it", "Hidden as far as possible (sealed sender)", "The service knows it"],
      ["Checked by experts", "No, a student project", "Yes, many times", "Yes, the protocol"],
    ],
  },
  choice: {
    title: "Why Hertz does not copy them",
    items: [
      ["History on every device", "Old keys are destroyed by the ratchet. A new device would start empty, or need a second system for backups. Hertz brings everything back with 12 words."],
      ["A web page forgets", "The ratchet is a state that must never be lost or go back. A browser can delete its storage at any time, and two open tabs would disagree."],
      ["Code that can be read", "Hertz has fewer than 200 lines for its cryptography, all on Web Crypto. A home-made Double Ratchet would be a risk of its own."],
      ["The price", "No forward secrecy. The honest next step would be the official library of Signal, not our own copy."],
    ] as [string, string][],
  },
  sources: { title: "Sources", text: "What this page says about their protocols comes from their own documents.", list: SOURCES },
};
export type SignalPage = typeof en;

const fr: SignalPage = {
  title: "Comment font Signal et WhatsApp",
  intro: "Les deux utilisent le protocole Signal. Ses clés changent à chaque message, et une clé volée n’ouvre donc presque rien. Voici ses trois parties, et ce que Hertz fait autrement.",
  contents: "Sur cette page",
  flows: {
    title: "Le premier message, et les groupes", intro: "Bob peut dormir, téléphone éteint. Ada trouve quand même un secret commun avec lui, car il a laissé des clés à l’avance.",
    play: "Lancer", pause: "Pause", next: "Étape suivante", again: "Recommencer",
    lanes: { ada: "Ada", server: "Leur serveur", bob: "Bob" },
    list: [
      { name: "Premier contact (X3DH)", steps: [
        ["bob", "server", "Bob laisse des clés publiques, bien avant", "Une clé d’identité pour toujours, une clé signée pour quelques jours, et une pile de clés qui servent une fois. Signal ajoute des clés ML-KEM."],
        ["ada", "server", "Ada demande Bob", "Elle veut lui écrire pour la première fois."],
        ["server", "ada", "Un jeu de ses clés", "Le serveur ne donne chaque clé de la pile qu’une fois. Il ne vérifie rien : Ada contrôle elle-même la signature de Bob."],
        ["ada", "ada", "Trois ou quatre Diffie-Hellman", "Elle mélange ses propres clés avec celles de Bob. HKDF fait un seul secret des résultats. Signal y mêle aussi ML-KEM : cette version s’appelle PQXDH."],
        ["ada", "bob", "Le premier message", "Avec les clés publiques d’Ada à côté. Le serveur transmet ce qu’il ne peut pas lire."],
        ["bob", "bob", "Bob se réveille, et calcule la même chose", "Puis il supprime la clé qui sert une fois. Personne ne pourra jamais recalculer ce secret, pas même lui."],
      ] },
      { name: "Groupe (Sender Keys)", steps: [
        ["ada", "ada", "Ada crée une clé pour ce groupe", "Une « sender key » : elle s’en sert pour écrire, les autres pour la lire."],
        ["ada", "bob", "Elle la donne à chaque membre", "Un par un, dans les discussions chiffrées qu’elle a déjà avec eux."],
        ["ada", "server", "Un message, chiffré une fois", "Que le groupe ait 5 ou 500 membres n’y change rien."],
        ["server", "bob", "Le serveur fait les copies", "Chaque membre l’ouvre avec la clé d’Ada, qui avance ensuite d’un cran."],
        ["ada", "ada", "Quelqu’un quitte le groupe", "Tout le monde jette les clés et en crée de nouvelles. La personne partie ne peut pas lire la suite."],
      ] },
    ],
  },
  ratchet: {
    title: "Le Double Ratchet : des clés qui ne tournent qu’en avant",
    intro: "Écrivez comme Ada ou Bob. Chaque message a sa propre clé, et la précédente est supprimée. Chaque fois que l’autre répond, un nouveau secret Diffie-Hellman commence une nouvelle chaîne. Volez ensuite le téléphone de Bob, et voyez le peu qu’il ouvre.",
    ada: "Ada écrit", bob: "Bob écrit", steal: "Voler les clés de Bob maintenant", again: "Recommencer",
    chain: "Chaîne {n} : {name} écrit", fresh: "nouveau secret Diffie-Hellman", key: "Clé du message", stolen: "Les clés de Bob sont copiées ici",
    closed: "Fermé", open: "Lisible par le voleur", healed: "Fermé à nouveau",
    status: {
      calm: "{count} messages, {count} clés différentes. Celles qui ont servi n’existent plus.",
      stolen: "Les anciens messages restent fermés : leurs clés ont disparu. C’est la confidentialité persistante. Laissez-les maintenant continuer.",
      leaking: "Le voleur lit : {open} messages sur {count}. Faites répondre Ada et Bob, chacun.",
      healed: "Bob a créé un nouveau secret que le voleur ne connaît pas. La conversation est guérie : {open} messages sur {count} étaient lisibles.",
    },
    note: "La chaîne est calculée pour de vrai, avec HKDF et HMAC-SHA-256. Seuls les secrets Diffie-Hellman sont inventés ici. Le voleur copie les clés, puis ne fait qu’écouter : qui tient le téléphone déverrouillé lit aussi l’historique à l’écran.",
  },
  compare: {
    title: "Hertz, Signal et WhatsApp côte à côte",
    head: ["", "Hertz", "Signal", "WhatsApp"],
    rows: [
      ["Protocole", "Hybride RSA et AES, comme PGP", "Protocole Signal", "Protocole Signal"],
      ["Clé d’un message", "Aléatoire, fermée pour chaque membre", "Issue du Double Ratchet", "Issue du Double Ratchet"],
      ["Chiffrement du texte", "AES-256-GCM", "AES-256-CBC et HMAC-SHA-256", "AES-256-CBC et HMAC-SHA-256"],
      ["Une clé privée est volée", "Les anciens messages peuvent être ouverts", "Les anciens messages restent fermés", "Les anciens messages restent fermés"],
      ["Groupes", "Une enveloppe avec une clé par membre", "Sender Keys", "Sender Keys"],
      ["Vérifier une personne", "Comparer un signal", "Comparer un numéro de sécurité, ou le scanner", "Comparer 60 chiffres, ou scanner un code"],
      ["Contre les ordinateurs quantiques", "Non", "Oui : PQXDH (2023) et SPQR (2025)", "Pas dans son livre blanc de 2023"],
      ["Nouvel appareil", "12 mots rendent tout l’historique", "Associé avec un code, ou une sauvegarde", "Associé avec un code, ou une sauvegarde"],
      ["Pour s’inscrire", "Adresse e-mail", "Numéro de téléphone", "Numéro de téléphone"],
      ["Code de l’application", "Public", "Public", "Privé"],
      ["Qui écrit à qui", "Le serveur le sait", "Caché autant que possible (sealed sender)", "Le service le sait"],
      ["Vérifié par des experts", "Non, un projet d’étudiants", "Oui, souvent", "Oui, le protocole"],
    ],
  },
  choice: {
    title: "Pourquoi Hertz ne les copie pas",
    items: [
      ["L’historique sur chaque appareil", "Le ratchet détruit les anciennes clés. Un nouvel appareil commencerait vide, ou demanderait un deuxième système de sauvegarde. Hertz rend tout avec 12 mots."],
      ["Une page web oublie", "Le ratchet est un état qui ne doit jamais se perdre ni reculer. Un navigateur peut effacer son stockage à tout moment, et deux onglets ouverts ne seraient pas d’accord."],
      ["Un code que l’on peut lire", "Hertz a moins de 200 lignes pour sa cryptographie, toutes sur Web Crypto. Un Double Ratchet fait maison serait un risque de plus."],
      ["Le prix", "Pas de confidentialité persistante. L’étape suivante, honnête, serait la bibliothèque officielle de Signal, pas notre propre copie."],
    ],
  },
  sources: { title: "Sources", text: "Ce que cette page dit de leurs protocoles vient de leurs propres documents.", list: SOURCES },
};
export const signalPage: Record<Lang, SignalPage> = { en, fr };

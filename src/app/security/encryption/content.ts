import type { Lang } from "@/i18n";
import type { FlowTexts } from "../Flows";

const en = {
  title: "Two keys instead of one",
  intro: "Asymmetric encryption is the idea behind Hertz, HTTPS, Signal and WhatsApp. Here it is from the beginning, with numbers small enough to follow, and then with the real ones.",
  contents: "On this page",
  flows: {
    title: "One key, two keys, or both", intro: "Ada writes to Bob. Eve sees everything that travels between them. Follow the four ways.",
    play: "Play", pause: "Pause", next: "Next step", again: "Start again",
    lanes: { ada: "Ada", eve: "Eve, on the line", bob: "Bob" },
    list: [
      { name: "One shared key", steps: [
        ["ada", "ada", "Ada closes the message with a key", "Symmetric encryption, for example AES. The same key closes and opens."],
        ["ada", "bob", "The closed message travels", "Eve gets a copy. Without the key it is noise."],
        ["ada", "bob", "And the key?", "Bob needs it too. If Ada sends it on the same line, Eve has it as well. This was the problem of cryptography for two thousand years."],
        ["eve", "eve", "Eve opens everything", "The encryption was perfect. The delivery of the key was not."],
      ] },
      { name: "Two keys", steps: [
        ["bob", "bob", "Bob makes a pair", "What one key closes, only the other one opens. He keeps the private key."],
        ["bob", "ada", "The public key travels in the open", "Eve gets a copy, and it does not help her: it closes, it does not open."],
        ["ada", "ada", "Ada closes with Bob’s public key", "From now on not even Ada can open it again."],
        ["ada", "bob", "The closed message travels", "Eve has the message and the public key. It is still not enough."],
        ["bob", "bob", "Bob opens with his private key", "It never left his device."],
      ] },
      { name: "Both together", steps: [
        ["bob", "ada", "Bob’s public key", "The slow, clever tool. It only closes very small things."],
        ["ada", "ada", "A new key for this message only", "256 random bits. AES closes the text, the photo or the film with it, very fast."],
        ["ada", "ada", "The small key goes in its own envelope", "It is closed with the public key of Bob. In a group: once for each member."],
        ["ada", "bob", "The two travel together", "This is hybrid encryption. Hertz does exactly this."],
        ["bob", "bob", "Bob opens the key, then the message", "The private key works on 32 bytes only, whatever the size of the message."],
      ] },
      { name: "Sign", steps: [
        ["ada", "ada", "Ada signs with her private key", "The pair used the other way round. She computes a fingerprint of the message, then a proof that only her key can make."],
        ["ada", "bob", "The message and its signature", "Eve can read a signature. She cannot make one."],
        ["bob", "bob", "Bob checks with Ada’s public key", "If one letter has changed, or if somebody else signed, the check fails."],
        ["eve", "bob", "Eve writes in the name of Ada", "Without the private key of Ada, her signature is wrong. Hertz shows “Signature not verified”."],
      ] },
    ] as FlowTexts["list"],
  },
  rsa: {
    title: "RSA, with a pencil", intro: "RSA hides a secret in a multiplication. These are the real operations, with tiny primes: 61 and 53. The public key is (3233, 17), the private key is 2753.",
    modes: { seal: "Close for Bob", sign: "Sign as Bob" }, letter: "One letter",
    steps: {
      number: "The letter is a number", sealed: "Closed with the public key", opened: "Opened with the private key", wrong: "Opened with the public key instead",
      signed: "Signed with the private key", checked: "Checked with the public key",
    },
    wrongNote: "Nonsense: the key that closed it does not open it.", checkedNote: "The same number: only the owner of the private key could do this.",
    crack: "Break this key", cracked: "Found after {count} divisions: 3233 = {p} × {q}. From these two numbers anybody can compute 2753.",
    real: "The keys of Hertz have 3072 bits: a number of 925 digits. Nobody has published a way to find its two primes with the computers of today, not even with all of them together.",
  },
  speed: {
    title: "Why nobody encrypts a photo with RSA", intro: "RSA with 3072 bits closes at most 318 bytes at a time, and opening is slow. Measure it on your own device.",
    run: "Measure", running: "Measuring…", again: "Measure again", aes: "1 MB with AES-256-GCM", rsa: "1 MB with RSA-3072 ({blocks} blocks)", ms: "{value} ms",
    note: "RSA is computed from {count} real blocks. On this device, AES is about {times} times faster. So RSA only carries the key.", failed: "This browser cannot measure here. Open the page over HTTPS.",
  },
  exchange: {
    title: "Diffie-Hellman: a secret that is never sent",
    intro: "There is a second way to solve the problem of the key. Two people mix numbers in public, and find the same secret. HTTPS, Signal and WhatsApp use it. Try it with small numbers.",
    ada: "Ada’s secret number", bob: "Bob’s secret number", sends: "sends {value}", finds: "finds {value}",
    eve: "Eve sees {g}, {p}, {A} and {B}, but not the secret. With numbers this small she could try them all. Real ones have more than 250 bits.",
    same: "Both have the same secret, and it was never sent.",
  },
  family: {
    title: "The family", intro: "They rest on different mathematical problems, so their keys have very different sizes. Hertz uses the first two.",
    head: ["Name", "Job", "Hard problem", "Public key", "Where"],
    rows: [
      ["RSA-3072", "Close, sign", "Find the two primes of a large number", "384 bytes", "Hertz messages, many certificates"],
      ["ECDSA P-256", "Sign", "Discrete logarithm on a curve", "64 bytes", "Hertz signatures, certificates of HTTPS"],
      ["X25519", "Agree on a secret", "Discrete logarithm on a curve", "32 bytes", "HTTPS, Signal, WhatsApp"],
      ["Ed25519", "Sign", "Discrete logarithm on a curve", "32 bytes", "SSH, Git"],
      ["ML-KEM-768", "Send a secret", "Lattices", "1184 bytes", "HTTPS and Signal, against quantum computers"],
    ],
    note: "A large quantum computer would break the first four. AES-256 would stay safe. This is why HTTPS and Signal already add ML-KEM to X25519: an attacker must break both.",
  },
  trust: {
    title: "The question that remains: whose key is it?",
    text: "Mathematics proves that a message was closed for a key. It does not prove that the key belongs to Bob. Somebody in the middle could give you their own. There are two answers.",
    items: [
      ["An authority confirms it", "HTTPS: a certificate says “this key belongs to this name”, signed by an authority that your browser trusts. Next page."],
      ["The two people compare it", "Hertz draws the key as a signal, Signal and WhatsApp show a long number. If both see the same, nobody is in the middle."],
    ] as [string, string][],
  },
};
export type Encryption = typeof en;

const fr: Encryption = {
  title: "Deux clés au lieu d’une",
  intro: "Le chiffrement asymétrique est l’idée derrière Hertz, HTTPS, Signal et WhatsApp. Le voici depuis le début, avec des nombres assez petits pour les suivre, puis avec les vrais.",
  contents: "Sur cette page",
  flows: {
    title: "Une clé, deux clés, ou les deux", intro: "Ada écrit à Bob. Eve voit tout ce qui circule entre eux. Suivez les quatre manières.",
    play: "Lancer", pause: "Pause", next: "Étape suivante", again: "Recommencer",
    lanes: { ada: "Ada", eve: "Eve, sur la ligne", bob: "Bob" },
    list: [
      { name: "Une clé partagée", steps: [
        ["ada", "ada", "Ada ferme le message avec une clé", "Chiffrement symétrique, par exemple AES. La même clé ferme et ouvre."],
        ["ada", "bob", "Le message fermé voyage", "Eve en a une copie. Sans la clé, c’est du bruit."],
        ["ada", "bob", "Et la clé ?", "Bob en a besoin aussi. Si Ada l’envoie sur la même ligne, Eve l’a également. Ce fut le problème de la cryptographie pendant deux mille ans."],
        ["eve", "eve", "Eve ouvre tout", "Le chiffrement était parfait. La livraison de la clé ne l’était pas."],
      ] },
      { name: "Deux clés", steps: [
        ["bob", "bob", "Bob crée une paire", "Ce qu’une clé ferme, seule l’autre l’ouvre. Il garde la clé privée."],
        ["bob", "ada", "La clé publique voyage à découvert", "Eve en a une copie, et cela ne l’aide pas : elle ferme, elle n’ouvre pas."],
        ["ada", "ada", "Ada ferme avec la clé publique de Bob", "À partir de là, même Ada ne peut plus l’ouvrir."],
        ["ada", "bob", "Le message fermé voyage", "Eve a le message et la clé publique. Cela ne suffit toujours pas."],
        ["bob", "bob", "Bob ouvre avec sa clé privée", "Elle n’a jamais quitté son appareil."],
      ] },
      { name: "Les deux ensemble", steps: [
        ["bob", "ada", "La clé publique de Bob", "L’outil lent et malin. Il ne ferme que de très petites choses."],
        ["ada", "ada", "Une nouvelle clé pour ce message seulement", "256 bits aléatoires. AES ferme avec elle le texte, la photo ou le film, très vite."],
        ["ada", "ada", "La petite clé a sa propre enveloppe", "Elle est fermée avec la clé publique de Bob. Dans un groupe : une fois par membre."],
        ["ada", "bob", "Les deux voyagent ensemble", "C’est le chiffrement hybride. Hertz fait exactement cela."],
        ["bob", "bob", "Bob ouvre la clé, puis le message", "La clé privée ne travaille que sur 32 octets, quelle que soit la taille du message."],
      ] },
      { name: "Signer", steps: [
        ["ada", "ada", "Ada signe avec sa clé privée", "La paire utilisée dans l’autre sens. Elle calcule une empreinte du message, puis une preuve que seule sa clé peut faire."],
        ["ada", "bob", "Le message et sa signature", "Eve peut lire une signature. Elle ne peut pas en faire une."],
        ["bob", "bob", "Bob vérifie avec la clé publique d’Ada", "Si une lettre a changé, ou si quelqu’un d’autre a signé, la vérification échoue."],
        ["eve", "bob", "Eve écrit au nom d’Ada", "Sans la clé privée d’Ada, sa signature est fausse. Hertz affiche « Signature non vérifiée »."],
      ] },
    ],
  },
  rsa: {
    title: "RSA, avec un crayon", intro: "RSA cache un secret dans une multiplication. Voici les vraies opérations, avec des nombres premiers minuscules : 61 et 53. La clé publique est (3233, 17), la clé privée est 2753.",
    modes: { seal: "Fermer pour Bob", sign: "Signer comme Bob" }, letter: "Une lettre",
    steps: {
      number: "La lettre est un nombre", sealed: "Fermé avec la clé publique", opened: "Ouvert avec la clé privée", wrong: "Ouvert avec la clé publique à la place",
      signed: "Signé avec la clé privée", checked: "Vérifié avec la clé publique",
    },
    wrongNote: "N’importe quoi : la clé qui a fermé n’ouvre pas.", checkedNote: "Le même nombre : seul le propriétaire de la clé privée pouvait faire cela.",
    crack: "Casser cette clé", cracked: "Trouvé après {count} divisions : 3233 = {p} × {q}. Avec ces deux nombres, tout le monde peut calculer 2753.",
    real: "Les clés de Hertz ont 3072 bits : un nombre de 925 chiffres. Personne n’a publié de moyen de trouver ses deux nombres premiers avec les ordinateurs d’aujourd’hui, même tous ensemble.",
  },
  speed: {
    title: "Pourquoi personne ne chiffre une photo avec RSA", intro: "RSA avec 3072 bits ferme au plus 318 octets à la fois, et l’ouverture est lente. Mesurez-le sur votre appareil.",
    run: "Mesurer", running: "Mesure…", again: "Mesurer encore", aes: "1 Mo avec AES-256-GCM", rsa: "1 Mo avec RSA-3072 ({blocks} blocs)", ms: "{value} ms",
    note: "RSA est calculé à partir de {count} vrais blocs. Sur cet appareil, AES est environ {times} fois plus rapide. RSA ne transporte donc que la clé.", failed: "Ce navigateur ne peut pas mesurer ici. Ouvrez la page en HTTPS.",
  },
  exchange: {
    title: "Diffie-Hellman : un secret jamais envoyé",
    intro: "Il existe une deuxième façon de résoudre le problème de la clé. Deux personnes mélangent des nombres en public, et trouvent le même secret. HTTPS, Signal et WhatsApp l’utilisent. Essayez avec de petits nombres.",
    ada: "Nombre secret d’Ada", bob: "Nombre secret de Bob", sends: "envoie {value}", finds: "trouve {value}",
    eve: "Eve voit {g}, {p}, {A} et {B}, mais pas le secret. Avec des nombres aussi petits, elle pourrait tous les essayer. Les vrais ont plus de 250 bits.",
    same: "Les deux ont le même secret, et il n’a jamais été envoyé.",
  },
  family: {
    title: "La famille", intro: "Ils reposent sur des problèmes mathématiques différents, et leurs clés ont donc des tailles très différentes. Hertz utilise les deux premiers.",
    head: ["Nom", "Rôle", "Problème difficile", "Clé publique", "Où"],
    rows: [
      ["RSA-3072", "Fermer, signer", "Trouver les deux nombres premiers d’un grand nombre", "384 octets", "Messages de Hertz, beaucoup de certificats"],
      ["ECDSA P-256", "Signer", "Logarithme discret sur une courbe", "64 octets", "Signatures de Hertz, certificats de HTTPS"],
      ["X25519", "Trouver un secret commun", "Logarithme discret sur une courbe", "32 octets", "HTTPS, Signal, WhatsApp"],
      ["Ed25519", "Signer", "Logarithme discret sur une courbe", "32 octets", "SSH, Git"],
      ["ML-KEM-768", "Envoyer un secret", "Réseaux euclidiens", "1184 octets", "HTTPS et Signal, contre les ordinateurs quantiques"],
    ],
    note: "Un grand ordinateur quantique casserait les quatre premiers. AES-256 resterait sûr. C’est pourquoi HTTPS et Signal ajoutent déjà ML-KEM à X25519 : un attaquant doit casser les deux.",
  },
  trust: {
    title: "La question qui reste : à qui est cette clé ?",
    text: "Les mathématiques prouvent qu’un message a été fermé pour une clé. Elles ne prouvent pas que la clé est celle de Bob. Quelqu’un au milieu pourrait vous donner la sienne. Il y a deux réponses.",
    items: [
      ["Une autorité le confirme", "HTTPS : un certificat dit « cette clé appartient à ce nom », signé par une autorité à laquelle votre navigateur fait confiance. Page suivante."],
      ["Les deux personnes comparent", "Hertz dessine la clé comme un signal, Signal et WhatsApp montrent un long numéro. Si les deux voient la même chose, personne n’est au milieu."],
    ],
  },
};
export const encryption: Record<Lang, Encryption> = { en, fr };

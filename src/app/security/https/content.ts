import type { Lang } from "@/i18n";
import type { FlowTexts } from "../Flows";

const en = {
  title: "What the padlock of the browser means",
  intro: "HTTPS is HTTP inside TLS, a tunnel between your browser and the server. This page opens the tunnel, shows who holds it, and why Hertz still encrypts inside it.",
  contents: "On this page",
  tunnel: {
    title: "Three ways to send “{text}”", intro: "Choose one, and see who can read the message on its way.", text: "Meet me at eight",
    modes: { http: "HTTP", https: "HTTPS", both: "HTTPS and end-to-end" },
    places: { you: "Your browser", network: "Wi-Fi and internet provider", server: "Server", database: "Database", friend: "Your friend" },
    notes: {
      http: "Everything is a postcard. Every device between you and the server can read it, and change it. Hertz never does this: it answers HTTP only to send you to HTTPS.",
      https: "The network sees the address of the server and an amount of noise. But the tunnel ends at the server, which reads everything. Most websites work like this.",
      both: "The envelope was closed before it entered the tunnel. The server carries it and stores it, but cannot open it. This is Hertz.",
    },
    readable: "readable", hidden: "noise",
  },
  flows: {
    title: "Inside the tunnel, step by step", intro: "Before the first letter of a page, your browser and the server need about two round trips.",
    play: "Play", pause: "Pause", next: "Next step", again: "Start again",
    lanes: { browser: "Browser", network: "Network", server: "Server", authority: "Authority" },
    list: [
      { name: "TLS 1.3 handshake", steps: [
        ["browser", "server", "Hello, and half of a secret", "ClientHello: the algorithms that the browser knows, the name of the site, and a public key made for this visit only."],
        ["server", "browser", "Hello, and the other half", "ServerHello: the chosen algorithm, and a public key made for this visit only."],
        ["browser", "browser", "Diffie-Hellman", "Both sides now compute the same secret, and HKDF makes the keys from it. From here on, everything is encrypted."],
        ["server", "browser", "The certificate", "“This public key belongs to this name”, signed by an authority. In TLS 1.3 the network does not even see it."],
        ["server", "browser", "A signature over the whole conversation", "It proves that the server holds the private key of the certificate, and that nobody has changed a word."],
        ["browser", "browser", "The checks", "Is the name right? The date? Is the authority known? If not, the browser shows its red page."],
        ["browser", "server", "Finished, and the first request", "One round trip after the hello, the page is asked for. The keys of this visit are forgotten afterwards: this is forward secrecy."],
      ] },
      { name: "HTTP leads to HTTPS", steps: [
        ["browser", "server", "http://, without a tunnel", "Somebody typed the address without https. This one request is readable."],
        ["server", "browser", "308: come back over HTTPS", "The proxy gives nothing else away here."],
        ["browser", "server", "https://, inside the tunnel", "The page is only delivered here."],
        ["server", "browser", "Strict-Transport-Security", "“For one year, do not even try HTTP.” The browser remembers it. Hertz leaves it out on localhost."],
      ] },
      { name: "Get a certificate", steps: [
        ["server", "server", "Caddy makes a key pair", "The private key stays on the server."],
        ["server", "authority", "I am chat.example.com", "Caddy asks Let’s Encrypt, over the ACME protocol. Nobody has to fill in a form."],
        ["authority", "server", "Prove it", "The authority calls that name on the internet, and expects an answer that only the real server can give."],
        ["authority", "server", "The certificate, signed", "Valid for a few weeks only. Caddy renews it by itself, long before the end."],
        ["authority", "network", "Written in public logs", "Certificate Transparency: everybody can see which certificates exist for a name. A false one would be noticed."],
      ] },
    ] as FlowTexts["list"],
  },
  now: {
    title: "Your connection, now", intro: "Read from your browser, on this page.",
    names: { address: "Address", tunnel: "Encrypted", version: "Version of HTTP", handshake: "Time of the TLS handshake" },
    yes: "Yes, by TLS", no: "No. This only happens on a computer for development.", reused: "None: an open tunnel was used again", ms: "{value} ms",
    note: "A page cannot read the certificate. Click on the icon next to the address to see it.",
  },
  chain: {
    title: "Why your browser believes a certificate", intro: "A chain of signatures, which ends at an authority that is already in your system.",
    items: [
      ["Root authority", "Its certificate came with your system or your browser. More than a hundred of them exist. Its private key is offline, in a vault."],
      ["Intermediate authority", "Signed by the root. It does the daily work, and can be replaced if something goes wrong."],
      ["The certificate of the site", "Signed by the intermediate one. It holds the name and the public key of the server."],
    ] as [string, string][],
    local: "On localhost no authority can confirm a name that everybody has. So Caddy creates its own small authority on your computer. Your browser shows a warning until you add that one to its list: this is what tools/trust-certificate.sh is for.",
  },
  versions: {
    title: "What Hertz accepts",
    head: ["", "TLS 1.3 (2018)", "TLS 1.2 (2008)", "Older ones"],
    rows: [
      ["Accepted by Hertz", "Yes, and preferred", "Yes", "No"],
      ["Round trips before the page", "1", "2", "2"],
      ["Agreement on the key", "X25519 with ML-KEM-768, X25519 or a NIST curve", "Elliptic curves only (ECDHE)", "Often RSA, without forward secrecy"],
      ["Encryption", "AES-GCM or ChaCha20-Poly1305", "The same two", "Weak ones existed, such as RC4"],
      ["The certificate on the network", "Hidden", "Visible", "Visible"],
    ],
  },
  compare: {
    title: "HTTPS and end-to-end encryption protect different things",
    head: ["Question", "HTTPS", "End-to-end (Hertz)"],
    rows: [
      ["Between which points?", "Your browser and the server", "Your browser and the one of your friend"],
      ["Can the server read the text?", "Yes", "No"],
      ["Who confirms the key?", "An authority", "You, when you compare the signals"],
      ["How long does a key live?", "One visit", "Until you replace it"],
      ["Does it protect the code of the page?", "Yes, on its way", "No. It needs HTTPS for this"],
      ["Does it hide who talks to whom?", "From the network, not from the server", "No"],
    ],
    note: "Neither replaces the other. Without HTTPS, somebody on the network could change the code that encrypts.",
  },
};
export type Https = typeof en;

const fr: Https = {
  title: "Ce que veut dire le cadenas du navigateur",
  intro: "HTTPS, c’est HTTP dans TLS, un tunnel entre votre navigateur et le serveur. Cette page ouvre le tunnel, montre qui le tient, et pourquoi Hertz chiffre encore à l’intérieur.",
  contents: "Sur cette page",
  tunnel: {
    title: "Trois façons d’envoyer « {text} »", intro: "Choisissez-en une, et voyez qui peut lire le message en chemin.", text: "On se voit à huit heures",
    modes: { http: "HTTP", https: "HTTPS", both: "HTTPS et bout en bout" },
    places: { you: "Votre navigateur", network: "Wi-Fi et fournisseur d’accès", server: "Serveur", database: "Base de données", friend: "Votre ami" },
    notes: {
      http: "Tout est une carte postale. Chaque appareil entre vous et le serveur peut la lire, et la changer. Hertz ne le fait jamais : il ne répond en HTTP que pour vous envoyer vers HTTPS.",
      https: "Le réseau voit l’adresse du serveur et une quantité de bruit. Mais le tunnel s’arrête au serveur, qui lit tout. La plupart des sites marchent ainsi.",
      both: "L’enveloppe a été fermée avant d’entrer dans le tunnel. Le serveur la transporte et la garde, mais ne peut pas l’ouvrir. C’est Hertz.",
    },
    readable: "lisible", hidden: "bruit",
  },
  flows: {
    title: "Dans le tunnel, étape par étape", intro: "Avant la première lettre d’une page, votre navigateur et le serveur ont besoin d’environ deux allers-retours.",
    play: "Lancer", pause: "Pause", next: "Étape suivante", again: "Recommencer",
    lanes: { browser: "Navigateur", network: "Réseau", server: "Serveur", authority: "Autorité" },
    list: [
      { name: "Poignée de main TLS 1.3", steps: [
        ["browser", "server", "Bonjour, et la moitié d’un secret", "ClientHello : les algorithmes que le navigateur connaît, le nom du site, et une clé publique créée pour cette visite seulement."],
        ["server", "browser", "Bonjour, et l’autre moitié", "ServerHello : l’algorithme choisi, et une clé publique créée pour cette visite seulement."],
        ["browser", "browser", "Diffie-Hellman", "Les deux côtés calculent maintenant le même secret, et HKDF en tire les clés. À partir d’ici, tout est chiffré."],
        ["server", "browser", "Le certificat", "« Cette clé publique appartient à ce nom », signé par une autorité. En TLS 1.3, le réseau ne le voit même pas."],
        ["server", "browser", "Une signature sur toute la conversation", "Elle prouve que le serveur a la clé privée du certificat, et que personne n’a changé un mot."],
        ["browser", "browser", "Les vérifications", "Le nom est-il juste ? La date ? L’autorité est-elle connue ? Sinon, le navigateur montre sa page rouge."],
        ["browser", "server", "Terminé, et la première demande", "Un aller-retour après le bonjour, la page est demandée. Les clés de cette visite sont ensuite oubliées : c’est la confidentialité persistante."],
      ] },
      { name: "HTTP mène à HTTPS", steps: [
        ["browser", "server", "http://, sans tunnel", "Quelqu’un a tapé l’adresse sans https. Cette seule demande est lisible."],
        ["server", "browser", "308 : revenez en HTTPS", "Le proxy ne donne rien d’autre ici."],
        ["browser", "server", "https://, dans le tunnel", "La page n’est livrée qu’ici."],
        ["server", "browser", "Strict-Transport-Security", "« Pendant un an, n’essayez même pas HTTP. » Le navigateur s’en souvient. Hertz ne l’envoie pas sur localhost."],
      ] },
      { name: "Obtenir un certificat", steps: [
        ["server", "server", "Caddy crée une paire de clés", "La clé privée reste sur le serveur."],
        ["server", "authority", "Je suis chat.example.com", "Caddy demande à Let’s Encrypt, avec le protocole ACME. Personne n’a de formulaire à remplir."],
        ["authority", "server", "Prouvez-le", "L’autorité appelle ce nom sur internet, et attend une réponse que seul le vrai serveur peut donner."],
        ["authority", "server", "Le certificat, signé", "Valable quelques semaines seulement. Caddy le renouvelle tout seul, bien avant la fin."],
        ["authority", "network", "Écrit dans des registres publics", "Certificate Transparency : tout le monde voit quels certificats existent pour un nom. Un faux serait remarqué."],
      ] },
    ],
  },
  now: {
    title: "Votre connexion, maintenant", intro: "Lu dans votre navigateur, sur cette page.",
    names: { address: "Adresse", tunnel: "Chiffrée", version: "Version de HTTP", handshake: "Durée de la poignée de main TLS" },
    yes: "Oui, par TLS", no: "Non. Cela n’arrive que sur un ordinateur de développement.", reused: "Aucune : un tunnel ouvert a été réutilisé", ms: "{value} ms",
    note: "Une page ne peut pas lire le certificat. Cliquez sur l’icône à côté de l’adresse pour le voir.",
  },
  chain: {
    title: "Pourquoi votre navigateur croit un certificat", intro: "Une chaîne de signatures, qui finit à une autorité déjà présente dans votre système.",
    items: [
      ["Autorité racine", "Son certificat est venu avec votre système ou votre navigateur. Il en existe plus de cent. Sa clé privée est hors ligne, dans un coffre."],
      ["Autorité intermédiaire", "Signée par la racine. Elle fait le travail quotidien, et peut être remplacée si quelque chose tourne mal."],
      ["Le certificat du site", "Signé par l’intermédiaire. Il contient le nom et la clé publique du serveur."],
    ],
    local: "Sur localhost, aucune autorité ne peut confirmer un nom que tout le monde possède. Caddy crée donc sa propre petite autorité sur votre ordinateur. Votre navigateur affiche un avertissement jusqu’à ce que vous l’ajoutiez à sa liste : c’est le rôle de tools/trust-certificate.sh.",
  },
  versions: {
    title: "Ce que Hertz accepte",
    head: ["", "TLS 1.3 (2018)", "TLS 1.2 (2008)", "Plus anciens"],
    rows: [
      ["Accepté par Hertz", "Oui, et préféré", "Oui", "Non"],
      ["Allers-retours avant la page", "1", "2", "2"],
      ["Accord sur la clé", "X25519 avec ML-KEM-768, X25519 ou une courbe du NIST", "Courbes elliptiques seulement (ECDHE)", "Souvent RSA, sans confidentialité persistante"],
      ["Chiffrement", "AES-GCM ou ChaCha20-Poly1305", "Les deux mêmes", "Il en existait de faibles, comme RC4"],
      ["Le certificat sur le réseau", "Caché", "Visible", "Visible"],
    ],
  },
  compare: {
    title: "HTTPS et le chiffrement de bout en bout protègent des choses différentes",
    head: ["Question", "HTTPS", "Bout en bout (Hertz)"],
    rows: [
      ["Entre quels points ?", "Votre navigateur et le serveur", "Votre navigateur et celui de votre ami"],
      ["Le serveur peut-il lire le texte ?", "Oui", "Non"],
      ["Qui confirme la clé ?", "Une autorité", "Vous, quand vous comparez les signaux"],
      ["Combien de temps vit une clé ?", "Une visite", "Jusqu’à ce que vous la remplaciez"],
      ["Protège-t-il le code de la page ?", "Oui, en chemin", "Non. Il a besoin de HTTPS pour cela"],
      ["Cache-t-il qui parle à qui ?", "Au réseau, pas au serveur", "Non"],
    ],
    note: "Aucun ne remplace l’autre. Sans HTTPS, quelqu’un sur le réseau pourrait changer le code qui chiffre.",
  },
};
export const https: Record<Lang, Https> = { en, fr };

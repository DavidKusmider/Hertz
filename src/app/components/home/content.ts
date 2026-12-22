import type { Lang } from "@/i18n";

interface Entry { name: string; text: string }
const en = {
  chat: {
    title: "You see a conversation. The server sees noise.",
    text: "Switch the view to compare. Messages and files are encrypted before they leave your browser, so the server never has a readable version.",
    you: "What you see", server: "What the server stores",
    friend: "Nova", me: "You",
    lines: ["I found the old antenna. It still works!", "No way. What do you hear?", "One station from Lisbon, very clear."],
  },
  features: {
    title: "Everything a messenger needs",
    items: [
      { name: "One to one, or in a group", text: "Up to 50 people. The owner can name co-admins, and give the group its picture, colour and description." },
      { name: "Voice messages", text: "Up to 5 minutes, drawn as a wave. The sound is encrypted too." },
      { name: "Reply, react, forward, share", text: "With pictures and files up to 10 MB. A deleted message disappears for everyone." },
      { name: "Messages that disappear", text: "After an hour, a day, a week or 30 days. You choose for each conversation." },
      { name: "Search that stays with you", text: "Your browser searches in your messages. The server never sees the words." },
      { name: "A signal for each friend", text: "A wave drawn from their key. Compare it once, and you know who you are talking to." },
    ] as Entry[],
  },
  knows: {
    title: "What the server knows",
    yes: "It knows", no: "It never knows",
    yesItems: ["Your name and email address", "Who is in which conversation", "When a message was sent"],
    noItems: ["What you write", "What is in your files, or their names", "Your 12 words and your private keys"],
    more: "See how it works, step by step",
  },
  questions: {
    title: "Questions",
    items: [
      { name: "What are the 12 words for?", text: "They bring your key back in another browser. Write them on paper: nobody can send them to you again." },
      { name: "What if I lose them?", text: "While a browser still has your key, you keep reading there. Otherwise you start again with new words: your old messages stay closed, and your friends see that your signal has changed." },
      { name: "Can the people who run the site read my messages?", text: "No. They only have the encrypted version. They can see who writes to whom, and when." },
      { name: "Do I have to install something?", text: "No. Hertz runs in the browser of a computer or a phone." },
    ] as Entry[],
  },
  end: { title: "Find your frequency", text: "An account takes two minutes: an email address, a password, 12 words." },
};
export type HomeContent = typeof en;
const fr: HomeContent = {
  chat: {
    title: "Vous voyez un échange. Le serveur voit du bruit.",
    text: "Changez de vue pour comparer. Les messages et les fichiers sont chiffrés avant de quitter votre navigateur : le serveur n’a jamais de version lisible.",
    you: "Ce que vous voyez", server: "Ce que le serveur garde",
    friend: "Nova", me: "Vous",
    lines: ["J’ai retrouvé la vieille antenne. Elle marche !", "Pas possible. Tu entends quoi ?", "Une station de Lisbonne, très claire."],
  },
  features: {
    title: "Tout ce qu’il faut à une messagerie",
    items: [
      { name: "À deux, ou en groupe", text: "Jusqu’à 50 personnes. Le propriétaire peut nommer des co-admins, et donner au groupe sa photo, sa couleur et sa description." },
      { name: "Messages vocaux", text: "Jusqu’à 5 minutes, dessinés comme une onde. Le son est chiffré aussi." },
      { name: "Répondre, réagir, transférer, partager", text: "Avec photos et fichiers jusqu’à 10 Mo. Un message supprimé disparaît pour tout le monde." },
      { name: "Des messages éphémères", text: "Après une heure, un jour, une semaine ou 30 jours. Vous choisissez pour chaque conversation." },
      { name: "Une recherche qui reste chez vous", text: "Votre navigateur cherche dans vos messages. Le serveur ne voit jamais les mots." },
      { name: "Un signal pour chaque ami", text: "Une onde dessinée à partir de sa clé. Comparez-la une fois, et vous savez à qui vous parlez." },
    ],
  },
  knows: {
    title: "Ce que sait le serveur",
    yes: "Il sait", no: "Il ne sait jamais",
    yesItems: ["Votre nom et votre adresse e-mail", "Qui est dans quelle conversation", "Quand un message a été envoyé"],
    noItems: ["Ce que vous écrivez", "Ce que contiennent vos fichiers, ni leurs noms", "Vos 12 mots et vos clés privées"],
    more: "Voir comment ça marche, pas à pas",
  },
  questions: {
    title: "Questions",
    items: [
      { name: "À quoi servent les 12 mots ?", text: "Ils font revenir votre clé dans un autre navigateur. Notez-les sur papier : personne ne pourra vous les renvoyer." },
      { name: "Et si je les perds ?", text: "Tant qu’un navigateur a encore votre clé, vous continuez à lire avec lui. Sinon, vous recommencez avec de nouveaux mots : vos anciens messages restent fermés, et vos amis voient que votre signal a changé." },
      { name: "Les responsables du site peuvent-ils lire mes messages ?", text: "Non. Ils n’ont que la version chiffrée. Ils peuvent voir qui écrit à qui, et quand." },
      { name: "Faut-il installer quelque chose ?", text: "Non. Hertz fonctionne dans le navigateur d’un ordinateur ou d’un téléphone." },
    ],
  },
  end: { title: "Trouvez votre fréquence", text: "Un compte prend deux minutes : une adresse e-mail, un mot de passe, 12 mots." },
};
export const homeContent: Record<Lang, HomeContent> = { en, fr };

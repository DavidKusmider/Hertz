# Hertz
> Projet scolaire de messagerie instantanée avec cryptographie avancée

Hertz est une application de messagerie sécurisée avec une cryptographie avancée. Les messages sont chiffrés en utilisant des règles de cryptographie asymétrique (paires de clés privées/publiques RSA, AES, SHA256).

## Cryptographie

Le chiffrement se fait de bout en bout, dans le navigateur. Le serveur ne reçoit que des textes et des fichiers chiffrés.

- [envelope.ts](./src/crypto/envelope.ts) : chaque message a sa propre clé AES-256-GCM, chiffrée pour chaque membre avec RSA-OAEP (3072 bits) et signée par l'auteur (ECDSA P-256).
- [identity.ts](./src/crypto/identity.ts) : création de la paire de clés et sauvegarde chiffrée par 12 mots.
- [deviceStore.ts](./src/crypto/deviceStore.ts) : clés privées non exportables, gardées par le navigateur.

> [!WARNING]
> Les messages écrits avant cette version utilisaient des clés créées par le serveur. Ils restent dans la base de données, mais ne sont plus lisibles.

## Fonctionnalités

- Inscription par e-mail et mot de passe, ou avec Google, GitHub, LinkedIn et Facebook
- Connexion en deux étapes facultative, liste des appareils connectés, suppression du compte
- Recherche et demandes d'amis, notifications (réponses, réactions, groupes) avec filtres et alertes, messages non lus, « écrit… », présence en ligne
- Conversations à deux et groupes personnalisables avec co-admins, réponses, réactions, transfert, modification, suppression
- Messages vocaux, images et fichiers chiffrés, messages éphémères, recherche dans le navigateur
- Quatre styles animés, thème clair ou sombre, anglais et français
- Limites contre les essais de mots de passe, jeton de formulaire, en-têtes de sécurité avec CSP, règles d'accès dans la base
- Historique des notifications : les anciennes y sont rangées après 7 jours et supprimées après un an
- Une documentation interactive de la sécurité dans l'application (<https://localhost/security>) : vue d'ensemble, détails, vie d'une clé privée, protocole et bibliothèques

## Technique

| Partie | Technologie |
| --- | --- |
| Site et serveur | Next.js 16, React 19, TypeScript 6, Tailwind CSS 3, Node.js 26 LTS |
| Temps réel | socket.io 4 |
| Base de données | PostgreSQL 17, règles d'accès par ligne (row level security) |
| Comptes | Dans l'application : Argon2id, sessions révocables, TOTP, OAuth |
| Chiffrement | Web Crypto dans le navigateur, @noble/hashes, @scure/bip39 |
| HTTPS | Caddy 2 |
| E-mails | SMTP, ou Mailpit sur votre ordinateur |

Docker lance cinq services : `proxy` (HTTPS), `app` (le site), `db` (PostgreSQL), `migrate` (met les tables à jour, puis s'arrête) et `mail`.

## Démarrage

Il faut Docker, et Node.js pour générer les secrets.

1. Ajouter les secrets à `.env` (les options sont dans [.env.example](./.env.example)) :

```bash
node tools/generate-secrets.mjs >> .env
```

2. Lancer le site :

```bash
docker compose up -d --build --wait
```

> [!NOTE]
> Vous aviez une version avec Supabase ? Gardez votre `.env` : `JWT_SECRET` sert à la place de `APP_SECRET`. Les comptes et les messages restent, et chacun se reconnecte une fois. Ajoutez `--remove-orphans` à la commande ci-dessus pour retirer les anciens conteneurs.

3. Créer quatre comptes de démonstration. La commande affiche leurs mots de passe et leurs mots :

```bash
docker compose run --rm demo
```

Le site est sur <https://localhost> et ses e-mails sur <http://localhost:8025>.

Le navigateur affiche un avertissement tant que l'autorité locale n'est pas approuvée. Ce script explique comment faire :

```bash
sh tools/trust-certificate.sh
```

> [!CAUTION]
> Les comptes de démonstration sont faits pour un ordinateur local. Ne les créez pas sur un site public.

## Tests

```bash
npm install
```

```bash
npx playwright install chromium
```

```bash
npm test
```

## Contributeurs

- Romain Barré
- Lucas Guillot
- David Kusmider
- Nicolas Mendy ([LinkedIn](https://www.linkedin.com/in/nicolas--dubois/) - [Mail : mendynicol@cy-tech.fr](mailto:mendynicol@cy-tech.fr))
- Ethan Orsolle

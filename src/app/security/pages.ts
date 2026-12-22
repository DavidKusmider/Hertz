import type { Text } from "@/i18n";

/** The documentation, in the order in which it is best read. */
export const PAGES: { href: string, name: Text, about: Text, group: Text }[] = [
  { href: "/security", name: "Overview", about: "Follow one message, and take its envelope apart", group: "Start" },
  { href: "/security/encryption", name: "Asymmetric encryption", about: "One key, two keys, RSA with a pencil, Diffie-Hellman", group: "The ideas" },
  { href: "/security/https", name: "HTTPS", about: "The tunnel, the TLS handshake, certificates", group: "The ideas" },
  { href: "/security/signal", name: "Signal and WhatsApp", about: "The Double Ratchet, groups, and a comparison", group: "The ideas" },
  { href: "/security/details", name: "Hertz in depth", about: "Every exchange, algorithm, table and barrier", group: "Inside Hertz" },
  { href: "/security/keys", name: "Private keys", about: "Their life, where they are kept, what a thief finds", group: "Inside Hertz" },
  { href: "/security/protocol", name: "Protocol and libraries", about: "The exact format, the threat model, the weak points", group: "Inside Hertz" },
];

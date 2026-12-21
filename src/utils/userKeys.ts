import { createPublicKey, generateKeyPairSync } from "node:crypto";

/** One cookie per account, so two people can share a browser. */
export const privateKeyCookie = (userId: string) => `privateKey_${userId}`;
/** Name used by the first version of the site. */
export const legacyPrivateKeyCookie = "privateKey";

export const generateUserKeyPair = () =>
  generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

export const isMatchingPair = (privateKey: string, publicKey: string) => {
  try {
    return createPublicKey(privateKey).export({ type: "spki", format: "pem" }).toString().trim() === publicKey.trim();
  } catch {
    return false;
  }
};

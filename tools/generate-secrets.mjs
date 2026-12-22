// Prints fresh values for the Docker stack: node tools/generate-secrets.mjs >> .env
import { randomBytes } from "node:crypto";

console.log(`
# Docker stack
POSTGRES_PASSWORD=${randomBytes(24).toString("hex")}
APP_SECRET=${randomBytes(32).toString("hex")}`);

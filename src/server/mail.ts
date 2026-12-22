import nodemailer, { type Transporter } from "nodemailer";
import { translator, type Lang, type Text } from "@/i18n";
import { fr } from "@/i18n/fr";
import { siteUrl } from "@/utils/env";

const env = process.env;
let transport: Transporter | undefined;
function getTransport() {
  const port = Number(env.SMTP_PORT) || 1025;
  return (transport ??= nodemailer.createTransport({
    host: env.SMTP_HOST || "localhost",
    port,
    secure: port === 465, // the other ports switch to TLS when the server offers it
    requireTLS: !!env.SMTP_USER, // a password is never sent in clear
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
  }));
}

const mails: Record<"confirm" | "reset", { title: Text, text: Text, button: Text }> = {
  confirm: { title: "Confirm your email address", text: "One click and your account is ready.", button: "Confirm my address" },
  reset: { title: "Choose a new password", text: "You asked to change the password of your account.", button: "Choose a password" },
};
const WAITS = [0, 10_000, 60_000, 300_000];

/**
 * Nobody waits for it: the page answers at once, the same for every address,
 * and a mail server that is down gets three more attempts.
 */
export function sendLink(kind: "confirm" | "reset", email: string, token: string, lang: Lang) {
  const t = translator(lang === "fr" ? fr : null);
  const { title, text, button } = mails[kind];
  const link = `${siteUrl()}/auth/confirm?kind=${kind}&token=${token}`;
  const ending = t("The link works once, for one hour. If you did not ask for this, ignore this email.");
  const html = `<!doctype html>
<html lang="${lang}">
<body style="margin:0;padding:32px 16px;background:#f7f1fb;color:#24103a;font-family:Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" style="max-width:480px;margin:auto;background:#ffffff;border-radius:16px"><tr><td style="padding:32px">
<p style="margin:0 0 24px;font-size:28px;font-weight:bold">Hertz</p>
<h1 style="margin:0 0 12px;font-size:20px">${t(title)}</h1>
<p style="margin:0 0 24px;line-height:1.5">${t(text)}</p>
<p style="margin:0 0 24px"><a href="${link.replace("&", "&amp;")}" style="display:inline-block;padding:12px 20px;background:#24103a;color:#ffffff;border-radius:10px;font-weight:bold;text-decoration:none">${t(button)}</a></p>
<p style="margin:0;font-size:14px;line-height:1.5;color:#5f4d73">${ending}</p>
</td></tr></table>
</body>
</html>`;
  const send = (attempt: number) => setTimeout(async () => {
    try {
      await getTransport().sendMail({
        from: { name: "Hertz", address: env.SMTP_FROM || "hertz@example.com" }, to: email, subject: t(title), html,
        text: `${t(text)}\n\n${link}\n\n${ending}`,
      });
    } catch (error) {
      console.error(`An email could not be sent (attempt ${attempt + 1} of ${WAITS.length}):`, (error as Error).message);
      if (attempt + 1 < WAITS.length) send(attempt + 1);
    }
  }, WAITS[attempt]);
  send(0);
}

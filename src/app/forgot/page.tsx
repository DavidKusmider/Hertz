import type { Metadata } from "next";
import Link from "next/link";
import AuthForm from "@/app/components/auth/AuthForm";
import AuthPage from "@/app/components/auth/AuthPage";
import { getT } from "@/i18n/server";
import { askReset } from "@/server/authActions";
import { formToken } from "@/server/formToken";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getT())("Forgot your password?") });

export default async function Page() {
  const t = await getT();
  return (
    <AuthPage title={t("Forgot your password?")} intro={t("We send you a link to choose a new one. Your messages stay safe: they depend on your 12 words, not on your password.")}>
      <AuthForm token={await formToken()} kind="forgot" action={askReset} submit="Send the link" />
      <p className="mt-6 text-center text-sm"><Link href="/login" className="underline underline-offset-4">{t("Back to the sign-in page")}</Link></p>
    </AuthPage>
  );
}

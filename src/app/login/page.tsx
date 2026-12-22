import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AuthForm from "@/app/components/auth/AuthForm";
import AuthPage from "@/app/components/auth/AuthPage";
import Providers from "@/app/components/auth/Providers";
import { getT } from "@/i18n/server";
import { getAccount } from "@/server/account";
import { signIn } from "@/server/authActions";
import { formToken } from "@/server/formToken";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getT())("Sign in") });

export default async function Page() {
  const { status } = await getAccount();
  if (status !== "none") redirect("/conversations");
  const t = await getT();
  return (
    <AuthPage title={t("Sign in")}>
      <AuthForm token={await formToken()} kind="login" action={signIn} submit="Sign in" />
      <p className="mt-3 text-center text-sm"><Link href="/forgot" className="underline underline-offset-4">{t("Forgot your password?")}</Link></p>
      <Providers />
      <p className="mt-6 text-center text-sm">{t("New here?")} <Link href="/signup" className="font-semibold underline underline-offset-4">{t("Create an account")}</Link></p>
    </AuthPage>
  );
}

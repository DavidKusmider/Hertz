import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AuthForm from "@/app/components/auth/AuthForm";
import AuthPage from "@/app/components/auth/AuthPage";
import Providers from "@/app/components/auth/Providers";
import { getT } from "@/i18n/server";
import { getAccount } from "@/server/account";
import { signUp } from "@/server/authActions";
import { formToken } from "@/server/formToken";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getT())("Create an account") });

export default async function Page() {
  const { status } = await getAccount();
  if (status !== "none") redirect("/conversations");
  const t = await getT();
  return (
    <AuthPage title={t("Create an account")} story="signup">
      <AuthForm token={await formToken()} kind="signup" action={signUp} submit="Create my account" />
      <Providers />
      <p className="mt-6 text-center text-sm">{t("Already have an account?")} <Link href="/login" className="font-semibold underline underline-offset-4">{t("Sign in")}</Link></p>
    </AuthPage>
  );
}

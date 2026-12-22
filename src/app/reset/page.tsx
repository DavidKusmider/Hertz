import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/app/components/auth/AuthForm";
import AuthPage from "@/app/components/auth/AuthPage";
import { getT } from "@/i18n/server";
import { getAccount } from "@/server/account";
import { resetPassword } from "@/server/authActions";
import { formToken } from "@/server/formToken";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getT())("Choose a new password") });

export default async function Page() {
  const { account, status } = await getAccount();
  if (!account?.mayReset) redirect("/forgot");
  if (status === "second") redirect("/verify?next=/reset");
  const t = await getT();
  return (
    <AuthPage title={t("Choose a new password")} intro={t("Your other devices are signed out.")}>
      <AuthForm token={await formToken()} kind="reset" action={resetPassword} submit="Save the password" />
    </AuthPage>
  );
}

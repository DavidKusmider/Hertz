import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/app/components/auth/AuthForm";
import AuthPage from "@/app/components/auth/AuthPage";
import { getT } from "@/i18n/server";
import { getAccount } from "@/server/account";
import { resetPassword } from "@/server/authActions";
import { formToken } from "@/server/formToken";

export const generateMetadata = (): Metadata => ({ title: getT()("Choose a new password") });

export default async function Page() {
  const { status } = await getAccount();
  if (status === "none") redirect("/forgot");
  if (status === "second") redirect("/verify?next=/reset");
  const t = getT();
  return (
    <AuthPage title={t("Choose a new password")} intro={t("Your other devices are signed out.")}>
      <AuthForm token={formToken()} kind="reset" action={resetPassword} submit="Save the password" />
    </AuthPage>
  );
}

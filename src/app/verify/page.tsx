import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/app/components/auth/AuthForm";
import AuthPage from "@/app/components/auth/AuthPage";
import { getT } from "@/i18n/server";
import { getAccount } from "@/server/account";
import { verifyCode } from "@/server/authActions";

export const generateMetadata = (): Metadata => ({ title: getT()("One more step") });

export default async function Page({ searchParams }: { searchParams: { next?: string } }) {
  const { status } = await getAccount();
  if (status === "none") redirect("/login");
  if (status === "ok") redirect("/conversations");
  const t = getT();
  return (
    <AuthPage title={t("One more step")} intro={t("Open your authenticator app and enter the code for Hertz.")}>
      <AuthForm kind="verify" action={verifyCode} submit="Verify" next={searchParams.next} />
      <form action="/auth/logout" method="post" className="mt-3"><button type="submit" className="btn btn-quiet w-full">{t("Use another account")}</button></form>
    </AuthPage>
  );
}

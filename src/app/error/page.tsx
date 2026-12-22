import Link from "next/link";
import { getT } from "@/i18n/server";
import EmptyState from "@/app/components/ui/EmptyState";

export default async function SignInErrorPage() {
  const t = await getT();
  return (
    <main className="flex h-dvh">
      <EmptyState isPage title={t("The sign-in did not work")}>
        <p className="mb-4">{t("The link may have expired or been used already. Sign in again.")}</p>
        <Link href="/login" className="btn btn-main">{t("Back to the sign-in page")}</Link>
      </EmptyState>
    </main>
  );
}

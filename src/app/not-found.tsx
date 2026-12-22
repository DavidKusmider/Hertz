import Link from "next/link";
import { getT } from "@/i18n/server";
import EmptyState from "@/app/components/ui/EmptyState";

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="flex h-dvh">
      <EmptyState isPage title={t("Nothing on this frequency")}>
        <p className="mb-4">{t("This page does not exist.")}</p>
        <Link href="/" className="btn btn-main">{t("Back to the home page")}</Link>
      </EmptyState>
    </main>
  );
}

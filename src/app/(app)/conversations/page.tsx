import type { Metadata } from "next";
import EmptyState from "@/app/components/ui/EmptyState";
import { getT } from "@/i18n/server";

export const generateMetadata = (): Metadata => ({ title: getT()("Chat") });

export default function ConversationsPage() {
  const t = getT();
  return (
    <main className="hidden flex-1 md:flex">
      <EmptyState title={t("Pick a frequency")}>{t("Open a conversation from the list, or start a new one.")}</EmptyState>
    </main>
  );
}

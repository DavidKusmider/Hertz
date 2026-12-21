import type { Metadata } from "next";
import EmptyState from "@/app/components/ui/EmptyState";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <main className="flex flex-1 flex-col px-5 py-6 md:px-10">
      <h1 className="display text-3xl">Notifications</h1>
      <EmptyState title="All quiet">You have no notifications.</EmptyState>
    </main>
  );
}

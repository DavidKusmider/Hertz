import type { Metadata } from "next";
import EmptyState from '../components/ui/EmptyState';

export const metadata: Metadata = { title: "Chat" };

export default function ConversationsPage() {
  return (
    <main className="hidden flex-1 md:flex">
      <EmptyState title="Pick a frequency">Open a conversation from the list, or start a new one.</EmptyState>
    </main>
  );
}

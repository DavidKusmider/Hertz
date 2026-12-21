import Link from "next/link";
import EmptyState from "@/app/components/ui/EmptyState";

export default function NotFound() {
  return (
    <main className="flex h-dvh">
      <EmptyState isPage title="Nothing on this frequency">
        <p className="mb-4">This page does not exist.</p>
        <Link href="/" className="btn btn-main">Back to the home page</Link>
      </EmptyState>
    </main>
  );
}

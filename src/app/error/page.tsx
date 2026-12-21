import Link from "next/link";
import EmptyState from "@/app/components/ui/EmptyState";

export default function SignInErrorPage() {
  return (
    <main className="flex h-dvh">
      <EmptyState isPage title="The sign-in did not work">
        <p className="mb-4">The link may have expired. Go back and sign in again.</p>
        <Link href="/" className="btn btn-main">Back to the home page</Link>
      </EmptyState>
    </main>
  );
}

import Link from "next/link";

export default function ErrorPage() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-4 bg-gray-100 p-6 text-center">
      <h1 className="text-2xl font-semibold text-gray-900">The sign-in did not work</h1>
      <p className="text-gray-600">Please try again. If it keeps failing, check the GitHub keys of the site.</p>
      <Link href="/" className="text-sky-600 hover:underline">Back to the home page</Link>
    </main>
  );
}

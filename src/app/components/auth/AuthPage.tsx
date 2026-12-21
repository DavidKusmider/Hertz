import Link from "next/link";
import LangButton from "../ui/LangButton";
import ThemeButton from "../ui/ThemeButton";
import Wordmark from "../ui/Wordmark";

/** Frame of the pages before the app: a panel on the line. */
const AuthPage: React.FC<{ title: string, intro?: string, children: React.ReactNode }> = ({ title, intro, children }) => (
  <div className="auth-line relative flex min-h-dvh flex-col overflow-hidden bg-sky">
    <header className="flex items-center justify-between p-4 md:px-10">
      <Link href="/" className="rounded-control p-1"><Wordmark className="text-5xl" /></Link>
      <div className="flex"><LangButton /><ThemeButton /></div>
    </header>
    <main className="relative m-auto w-full max-w-md p-4 pb-16">
      <div className="rounded-panel bg-surface p-6 shadow-float sm:p-8">
        <h1 className="display text-3xl">{title}</h1>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  </div>
);

export default AuthPage;

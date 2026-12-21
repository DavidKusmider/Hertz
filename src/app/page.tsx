import Link from "next/link";
import { FaGithub } from "react-icons/fa6";
import Tuner from "./components/home/Tuner";
import ThemeButton from "./components/ui/ThemeButton";
import { getAuthUser } from "./conversations/actions";

const letters = [["H", 135], ["e", 95], ["r", 60], ["t", 70], ["z", 145]] as const;

export default async function Home() {
  const { user } = await getAuthUser();

  return (
    <div className="flex min-h-dvh flex-col bg-sky">
      <main className="flex-1 pb-10">
        <div className="mx-auto grid max-w-6xl items-end gap-x-10 gap-y-7 px-5 pb-8 pt-6 md:px-10 lg:grid-cols-[1fr_18rem] lg:pt-12">
          <h1 aria-label="Hertz" className="wordmark -ml-[0.055em] text-[26vw] lg:text-[min(17.5vw,14rem)]">
            {letters.map(([letter, width], index) => (
              <span key={letter} aria-hidden="true" style={{ "--w": `${width}%`, "--i": index } as React.CSSProperties}>{letter}</span>
            ))}
          </h1>
          <div className="flex flex-col items-start gap-5">
            <p className="text-lg leading-snug">Encrypted messages, tuned to the people you choose. For everyone else, they are noise.</p>
            {user ? (
              <div className="flex flex-wrap gap-2">
                <Link href="/conversations" className="btn btn-home">Open your conversations</Link>
                <form action="/auth/logout" method="post"><button type="submit" className="btn btn-quiet">Logout</button></form>
              </div>
            ) : (
              <form action="/auth/login" method="post">
                <button type="submit" className="btn btn-home"><FaGithub size={20} aria-hidden="true" />Sign in with GitHub</button>
              </form>
            )}
          </div>
        </div>
        <Tuner />
      </main>
      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 pb-4 text-sm md:px-10">
        <p>A project by CY Tech students. <a className="underline underline-offset-4" href="https://github.com/DavidKusmider/Hertz-Application-de-Messagerie-S-curis-e-avec-Cryptographie-Avanc-e">Read the code</a></p>
        <ThemeButton />
      </footer>
    </div>
  );
}

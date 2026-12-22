import { redirect } from "next/navigation";
import Alerts from "../components/shell/Alerts";
import HertzProvider from "../components/shell/HertzProvider";
import KeyGate from "../components/shell/KeyGate";
import Navigation from "../components/shell/Navigation";
import PhoneBar from "../components/shell/PhoneBar";
import { getAccount } from "@/server/account";
import { getSnapshot } from "@/server/data";

/** Frame of every page that needs an account. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { status } = await getAccount();
  if (status === "none") redirect("/login");
  if (status === "second") redirect("/verify");
  const snapshot = await getSnapshot();
  if (!snapshot) throw new Error("The profile of this account is missing");

  return (
    <HertzProvider key={snapshot.me.id} initial={snapshot}>
      <div className="flex h-dvh flex-col md:flex-row">
        <Alerts />
        <PhoneBar />
        <Navigation />
        <div className="flex min-h-0 min-w-0 flex-1"><KeyGate>{children}</KeyGate></div>
      </div>
    </HertzProvider>
  );
}

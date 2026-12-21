import { redirect } from "next/navigation";
import LiveUpdates from "./LiveUpdates";
import Navigation from "./Navigation";
import { getAuthUser } from "@/app/conversations/actions";

/** Frame of every page that needs an account. */
export default async function AppFrame({ children }: { children: React.ReactNode }) {
  const { user } = await getAuthUser();
  if (!user) redirect("/");

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <LiveUpdates />
      <Navigation />
      <div className="flex min-h-0 min-w-0 flex-1">{children}</div>
    </div>
  );
}

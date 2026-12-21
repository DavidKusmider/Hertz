import { redirect } from "next/navigation";
import Sidebar from "./Sidebar";
import {
  getAllGroups,
  getAllUserGroup,
  getAllUserRelation,
  getAuthUser,
  getUsersMetadata
} from "@/app/conversations/actions";

/** Frame of every page that needs an account. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getAuthUser();
  if (!user) redirect("/");

  const [groups, userGroups, userRelations, usersMetadata] = await Promise.all([
    getAllGroups(),
    getAllUserGroup(),
    getAllUserRelation(),
    getUsersMetadata(),
  ]);

  return (
    <Sidebar user={user} groups={groups} userGroups={userGroups} userRelations={userRelations} userMetadata={usersMetadata}>
      <div className="h-full">
        {children}
      </div>
    </Sidebar>
  );
}

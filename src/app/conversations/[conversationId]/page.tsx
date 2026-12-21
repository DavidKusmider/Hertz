import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Header from "./components/Header";
import ChatRoom from "./components/ChatRoom";
import { getAllMessages, getAuthUser, getGroup, getGroupMembers, getUsersMetadata } from "../actions"
import { readMessage } from "@/utils/readMessage";
import { privateKeyCookie } from "@/utils/userKeys";

export default async function ChatId({ params }: { params: { conversationId: string } }) {
  const { user } = await getAuthUser();
  if (!user) redirect("/");

  const group = await getGroup(params.conversationId);
  if (!group) redirect("/conversations");

  const [links, rows, usersMetadata] = await Promise.all([
    getGroupMembers(group.id),
    getAllMessages(group.id),
    getUsersMetadata(),
  ]);
  const privateKey = cookies().get(privateKeyCookie(user.id))?.value;
  const messages = await Promise.all(rows.map((row) => readMessage(row, user.id, privateKey)));
  const memberIds = links.map((link) => link.id_user);

  return (
    <div className="lg:pl-80 h-full">
      <div className="h-full flex flex-col">
        <Header group={group} memberCount={memberIds.length} isCreator={group.id_user_creator === user.id} />
        <ChatRoom
          groupId={group.id}
          userId={user.id}
          memberIds={memberIds}
          usersMetadata={usersMetadata}
          initialMessages={messages}
          privateKey={privateKey}
        />
      </div>
    </div>
  );
}

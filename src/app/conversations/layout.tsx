import AppFrame from "../components/shell/AppFrame";
import ConversationList from "./components/ConversationList";
import { getAllGroups, getAllUserGroup, getAuthUser, getUsersMetadata } from "./actions";

export default async function ConversationsLayout({ children }: { children: React.ReactNode }) {
  const [{ user }, groups, links, people] = await Promise.all([
    getAuthUser(), getAllGroups(), getAllUserGroup(), getUsersMetadata(),
  ]);

  const conversations = groups.map((group) => {
    const memberIds = links.filter((link) => link.id_group === group.id).map((link) => link.id_user);
    return { group, memberIds, others: people.filter((person) => person.id !== user?.id && memberIds.includes(person.id)) };
  }).filter(({ memberIds }) => user && memberIds.includes(user.id));

  return (
    <AppFrame>
      <ConversationList conversations={conversations} people={people.filter((person) => person.id !== user?.id)} />
      {children}
    </AppFrame>
  );
}

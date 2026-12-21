import type { Metadata } from "next";
import FriendsView from "./components/FriendsView";
import { getAllUserRelation, getAuthUser, getUsersMetadata } from "../conversations/actions";

export const metadata: Metadata = { title: "Friends" };

export default async function FriendsPage() {
  const [{ user }, relations, people] = await Promise.all([getAuthUser(), getAllUserRelation(), getUsersMetadata()]);
  if (!user) return null; // the layout redirects

  const friendIds = relations.map((relation) => (relation.id_user === user.id ? relation.id_other_user : relation.id_user));
  return (
    <FriendsView
      me={people.find((person) => person.id === user.id)}
      friends={people.filter((person) => friendIds.includes(person.id))}
      others={people.filter((person) => person.id !== user.id && !friendIds.includes(person.id))}
    />
  );
}

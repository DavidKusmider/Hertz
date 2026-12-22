// Live updates. socket.js runs in the same process and shares these.
import type { Server } from "socket.io";
import type { MessageRow, Person } from "@/types";

const shared = globalThis as typeof globalThis & { hertzIo?: Server; hertzOnline?: Map<string, number> };

export const isOnline = (userId: string) => (shared.hertzOnline?.get(userId) ?? 0) > 0;

/** socket.io takes an empty list for "everybody": then, nobody must be meant. */
const some = (rooms: string[]) => (rooms.length ? shared.hertzIo?.in(rooms) : undefined);
const people = (userIds: string[]) => some(userIds.map((id) => `u:${id}`));

export const live = {
  /** A message is new, edited, deleted, or has other reactions. */
  message: (groupId: string, row: MessageRow, isNew = false) => shared.hertzIo?.to(`g:${groupId}`).emit("message", row, isNew),
  /** These people must reload their lists. */
  changed: (userIds: string[]) => people(userIds)?.emit("changed"),
  groupChanged: (groupId: string) => shared.hertzIo?.to(`g:${groupId}`).emit("changed"),
  /** Somebody has joined, or has a new name, picture or key: everybody updates their list. */
  person: (person: Person) => shared.hertzIo?.emit("person", person),
  personGone: (id: string) => shared.hertzIo?.emit("person_gone", id),
  /** From now on these two see each other come online, or no longer. */
  friends: (a: string, b: string, areFriends: boolean) => {
    shared.hertzIo?.sockets.sockets.forEach(({ data }) => {
      const other = data.id === a ? b : data.id === b ? a : null;
      if (!other) return;
      data.friends.delete(`u:${other}`);
      if (areFriends) data.friends.add(`u:${other}`);
    });
  },
  join: (userIds: string[], groupId: string) => people(userIds)?.socketsJoin(`g:${groupId}`),
  leave: (userIds: string[], groupId: string) => people(userIds)?.socketsLeave(`g:${groupId}`),
  closeGroup: (groupId: string) => {
    shared.hertzIo?.to(`g:${groupId}`).emit("changed");
    shared.hertzIo?.socketsLeave(`g:${groupId}`);
  },
  signOut: (rooms: string[]) => {
    some(rooms)?.emit("signed_out");
    some(rooms)?.disconnectSockets(true);
  },
};

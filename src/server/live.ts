// Live updates. socket.js runs in the same process and shares these.
import type { Server } from "socket.io";
import type { MessageRow, Person } from "@/types";

const shared = globalThis as typeof globalThis & { hertzIo?: Server; hertzOnline?: Map<string, number> };

export const isOnline = (userId: string) => (shared.hertzOnline?.get(userId) ?? 0) > 0;

export const live = {
  /** A message is new, edited, deleted, or has other reactions. */
  message: (groupId: string, row: MessageRow, isNew = false) => shared.hertzIo?.to(`g:${groupId}`).emit("message", row, isNew),
  /** These people must reload their lists. */
  changed: (userIds: string[]) => shared.hertzIo?.to(userIds.map((id) => `u:${id}`)).emit("changed"),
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
  join: (userIds: string[], groupId: string) => shared.hertzIo?.in(userIds.map((id) => `u:${id}`)).socketsJoin(`g:${groupId}`),
  leave: (userIds: string[], groupId: string) => shared.hertzIo?.in(userIds.map((id) => `u:${id}`)).socketsLeave(`g:${groupId}`),
  closeGroup: (groupId: string) => {
    shared.hertzIo?.to(`g:${groupId}`).emit("changed");
    shared.hertzIo?.socketsLeave(`g:${groupId}`);
  },
  signOut: (rooms: string[]) => {
    shared.hertzIo?.to(rooms).emit("signed_out");
    shared.hertzIo?.in(rooms).disconnectSockets(true);
  },
};

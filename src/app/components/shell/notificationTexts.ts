import type { Text } from "@/i18n";
import type { Notification } from "@/types";

export const notificationTexts: Record<Notification["kind"], Text> = {
  friend_request: "{name} wants to be your friend.",
  friend_accepted: "{name} is now your friend.",
  group_added: "{name} added you to “{group}”.",
  admin_added: "{name} made you a co-admin of “{group}”.",
  reply: "{name} replied to your message.",
  reaction: "{name} reacted to your message.",
  group_removed: "{name} removed you from “{group}”.",
  group_deleted: "{name} deleted the group “{group}”.",
};
export const isInteraction = ({ kind }: Notification) => kind === "reply" || kind === "reaction";
export const placeOf = (one: Notification) =>
  !one.id_group ? (one.kind.startsWith("friend") ? "/friends" : "/notifications")
    : `/conversations/${one.id_group}${one.id_message ? `?m=${one.id_message}` : ""}`;

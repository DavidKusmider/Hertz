export type Person = { id: string; user_pseudo: string; user_profile_picture: string; public_key: string | null; is_demo: boolean };

export type Me = Person & {
  email: string;
  hasPassword: boolean;
  /** The authenticator app, when two-factor sign-in is on. */
  factorId: string | null;
  /** The private key, encrypted with the recovery phrase. */
  backup: string | null;
};

/** state_relation: 0 = asked, 1 = accepted. */
export type Relation = { id_user: string; id_other_user: string; state_relation: 0 | 1 };

export type Conversation = {
  id: string;
  name: string;
  about: string;
  emoji: string;
  /** Index of a tint: --key-0 to --key-5. */
  tint: number | null;
  picture: string;
  creator: string;
  is_direct: boolean;
  /** Seconds before a new message disappears. */
  ttl: number | null;
  members: string[];
  /** Co-admins. The creator is not in this list. */
  admins: string[];
  unread: number;
  last_read: number;
  last_id: number | null;
  last_user: string | null;
  last_content: string | null;
  last_at: string | null;
};

export type Notification = {
  id: number;
  id_actor: string;
  id_group: string | null;
  id_message: number | null;
  /** Name of a group that is out of reach. */
  detail: string | null;
  kind: "friend_request" | "friend_accepted" | "group_added" | "admin_added" | "reply" | "reaction" | "group_removed" | "group_deleted";
  created_at: string;
  read_at: string | null;
};

/** Everything the frame of the app shows. */
export type Snapshot = {
  me: Me;
  people: Person[];
  relations: Relation[];
  conversations: Conversation[];
  notifications: Notification[];
  online: string[];
  /** Proves that a form comes from our own page. */
  formToken: string;
};

/** As stored: the content is encrypted, or null once the message is deleted. */
export type MessageRow = {
  id: number;
  id_group: string;
  id_user: string;
  content: string | null;
  created_at: string;
  edited_at: string | null;
  expires_at: string | null;
  reaction: { id_user: string; content: string }[];
};

/** A recording: its length, and the heights (0 to 100) that draw its wave. */
export type Voice = { seconds: number; peaks: number[] };
export type SharedFile = { id: string; name: string; type: string; size: number; key: string; iv: string; voice?: Voice };
/** What is inside the encrypted envelope. */
export type MessageBody = { text: string; reply?: number; file?: SharedFile; forwarded?: true };

export type ReadableMessage = Omit<MessageRow, "content" | "reaction"> & {
  state: "ok" | "deleted" | "unreadable";
  body: MessageBody;
  /** Signed with the current key of its author. */
  verified: boolean;
  reactions: { id_user: string; emoji: string }[];
  live?: boolean;
};

export type DeviceSession = { id: string; created_at: string; last_used: string; user_agent: string | null; is_current: boolean };

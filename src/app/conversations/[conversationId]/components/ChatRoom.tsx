'use client';

import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import Body from "./Body";
import Form from "./Form";
import { insertMessage } from "../../actions";
import { SocketContext } from "@/app/conversations/socketContext";
import { ChatMessage, UserMetadata } from "@/types/databases.types";
import { decryptMessage, EncryptedMessage, encryptMessage } from "@/utils/cryptoUtils";

interface ChatRoomProps {
  groupId: string;
  userId: string;
  memberIds: string[];
  usersMetadata: UserMetadata[];
  initialMessages: ChatMessage[];
  privateKey?: string;
}

interface IncomingMessage {
  id: number;
  id_user: string;
  created_at: string;
  payload: EncryptedMessage;
}

const ChatRoom: React.FC<ChatRoomProps> = ({
  groupId, userId, memberIds, usersMetadata, initialMessages, privateKey
}) => {
  const socket = useContext(SocketContext);
  const [liveMessages, setLiveMessages] = useState<ChatMessage[]>([]);

  // Saved messages plus the ones that arrived since the page was loaded.
  const messages = useMemo(() => {
    const byId = new Map([...liveMessages, ...initialMessages].map((message) => [message.id, message]));
    return Array.from(byId.values()).sort((a, b) => a.id - b.id);
  }, [initialMessages, liveMessages]);

  const add = useCallback((message: ChatMessage) => setLiveMessages((current) => [...current, message]), []);

  useEffect(() => {
    const join = () => socket.emit("joinRoom", groupId);
    const receive = async ({ id, id_user, created_at, payload }: IncomingMessage) => {
      let text: string | null = null;
      try {
        text = await decryptMessage(payload, userId, privateKey!, { groupId, authorId: id_user });
      } catch {
        // Shown as unreadable.
      }
      add({ id, id_user, created_at, text, live: true });
    };

    if (socket.connected) join();
    socket.on("connect", join); // also after a lost connection
    socket.on("receive_message", receive);
    return () => {
      socket.off("connect", join);
      socket.off("receive_message", receive);
    };
  }, [socket, groupId, userId, privateKey, add]);

  const send = async (text: string): Promise<boolean> => {
    try {
      const members = usersMetadata
        .filter((person) => memberIds.includes(person.id) && person.public_key)
        .map((person) => ({ id: person.id, publicKey: person.public_key! }));
      const payload = await encryptMessage(text, members, { groupId, authorId: userId });
      const saved = await insertMessage(JSON.stringify(payload), groupId);
      if (!saved) throw new Error("the message was not saved");

      const { id, id_user, created_at } = saved;
      add({ id, id_user, created_at, text });
      socket.emit("send_message", groupId, { id, id_user, created_at, payload });
      return true;
    } catch (error) {
      console.error("Sending failed:", error);
      toast.error("Your message was not sent. Try again.");
      return false;
    }
  };

  return (
    <>
      <Body messages={messages} usersMetadata={usersMetadata} userId={userId} />
      <Form onSend={send} />
    </>
  );
};

export default ChatRoom;

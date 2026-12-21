'use client';

import { useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import { SocketContext } from "@/app/conversations/socketContext";

/** Reloads the lists when somebody creates, leaves or deletes a group. */
const LiveUpdates = () => {
  const router = useRouter();
  const socket = useContext(SocketContext);

  useEffect(() => {
    const reload = () => router.refresh();
    socket.on("groups_changed", reload);
    return () => {
      socket.off("groups_changed", reload);
    };
  }, [socket, router]);

  return null;
};

export default LiveUpdates;

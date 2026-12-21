import { createContext } from "react";
import { io } from "socket.io-client";

// Same address as the page. No connection while the server renders.
const inBrowser = typeof window !== "undefined";

export const socket = io(inBrowser ? window.location.origin : "http://localhost", { autoConnect: inBrowser });
export const SocketContext = createContext(socket);

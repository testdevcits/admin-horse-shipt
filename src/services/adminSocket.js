import { io } from "socket.io-client";
import { SOCKET_BASE_URL } from "../config/api";

let adminSocket = null;
let socketIdentity = null;
const SOCKET_PATH = process.env.REACT_APP_SOCKET_PATH || "/socket.io";
const SOCKET_TRANSPORTS = (
  process.env.REACT_APP_SOCKET_TRANSPORTS || "polling,websocket"
)
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

export const getAdminSocket = ({ user, token } = {}) => {
  if (!token || !user) return null;

  const userId = user.id || user._id;
  const role = user.role || "admin";

  if (!userId) return null;

  const identity = `${userId}:${role}:${token}`;
  if (adminSocket && socketIdentity !== identity) disconnectAdminSocket();

  if (!adminSocket) {
    socketIdentity = identity;
    adminSocket = io(SOCKET_BASE_URL, {
      autoConnect: false,
      path: SOCKET_PATH,
      transports: SOCKET_TRANSPORTS,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    adminSocket.on("connect", () => {
      adminSocket.emit("horse_shipt:join_admin_room");
    });
  }

  adminSocket.auth = { userId, role, token };

  if (!adminSocket.connected && !adminSocket.active) {
    adminSocket.connect();
  }

  return adminSocket;
};

export const disconnectAdminSocket = () => {
  if (!adminSocket) return;
  adminSocket.disconnect();
  adminSocket.removeAllListeners();
  adminSocket = null;
  socketIdentity = null;
};

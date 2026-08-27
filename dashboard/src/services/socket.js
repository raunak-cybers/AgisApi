import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_ADMIN_API_URL || window.location.origin;

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    socket.on('connect', () => {
      console.log('[Socket] Connected to SentinelGate live feed');
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected from SentinelGate live feed');
    });
  }
  return socket;
}

export default getSocket;

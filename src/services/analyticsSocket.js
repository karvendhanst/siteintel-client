import { useAppProxy } from './apiOrigin';
import { io } from 'socket.io-client';

let socketInstance = null;

export const getAnalyticsSocket = () => {
  if (socketInstance) return socketInstance;

  const baseUrl = useAppProxy ? window.location.origin : (import.meta.env.VITE_SOCKET_URL || window.location.origin).replace(/\/$/, '');
  socketInstance = io(`${baseUrl}/analytics`, {
    path: '/socket.io',
    withCredentials: true,
    autoConnect: true,
    transports: useAppProxy ? ['polling'] : ['websocket', 'polling'],
  });

  return socketInstance;
};

export const disconnectAnalyticsSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};

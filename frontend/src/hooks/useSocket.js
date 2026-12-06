import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export function useSocket(roomId) {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:8000', {
      transports: ['websocket'],
      autoConnect: true,
    });

    socketRef.current = socket;

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    if (roomId) {
      socket.emit('join_room', roomId);
    }

    return () => {
      if (roomId) {
        socket.emit('leave_room', roomId);
      }
      socket.disconnect();
    };
  }, [roomId]);

  return { socket: socketRef.current, isConnected };
}

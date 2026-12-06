import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export function useSocket(roomId) {
  const socketRef = useRef(null);
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const s = io(import.meta.env.VITE_SOCKET_URL || '/api', {
      transports: ['websocket'],
      autoConnect: true,
    });

    socketRef.current = s;
    setSocket(s);

    const onConnect = () => {
      setIsConnected(true);
      if (roomId) s.emit('join_room', roomId);
    };
    const onDisconnect = () => setIsConnected(false);

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);

    // If already connected when effect runs (rare but possible)
    if (s.connected) {
      setIsConnected(true);
      if (roomId) s.emit('join_room', roomId);
    }

    return () => {
      if (roomId) s.emit('leave_room', roomId);
      s.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [roomId]);

  return { socket, isConnected };
}

import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export function useSocket(roomId) {
  const socketRef = useRef(null);
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || '/api';
    const s = io(socketUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = s;
    setSocket(s);

    const onConnect = () => {
      setIsConnected(true);
      setError(null);
      if (roomId) s.emit('join_room', roomId);
    };
    const onDisconnect = () => setIsConnected(false);
    const onConnectError = (err) => {
      setError(err.message || 'Socket connection failed');
      setIsConnected(false);
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('connect_error', onConnectError);

    if (s.connected) {
      setIsConnected(true);
      if (roomId) s.emit('join_room', roomId);
    }

    return () => {
      if (roomId) s.emit('leave_room', roomId);
      s.disconnect();
      setSocket(null);
      setIsConnected(false);
      setError(null);
    };
  }, [roomId]);

  return { socket, isConnected, error };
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

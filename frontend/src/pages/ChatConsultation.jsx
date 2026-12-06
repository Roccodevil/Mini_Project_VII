import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';

export default function ChatConsultation() {
  const { consultationId } = useParams();
  const { socket, isConnected } = useSocket(consultationId);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'system',
      text: 'Your consultation room is live. Share updates or ask for guidance.',
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (!socket) return undefined;

    const handleMessage = (payload) => {
      setMessages((prev) => [...prev, { id: Date.now(), ...payload }]);
    };

    const handleTyping = (payload) => {
      setTyping(Boolean(payload?.isTyping));
    };

    socket.on('chat_message', handleMessage);
    socket.on('typing', handleTyping);

    return () => {
      socket.off('chat_message', handleMessage);
      socket.off('typing', handleTyping);
    };
  }, [socket]);

  const canSend = useMemo(() => input.trim().length > 0 && isConnected, [input, isConnected]);

  const sendMessage = () => {
    if (!canSend) return;

    const payload = { room: consultationId, sender: 'me', text: input.trim() };
    socket.emit('chat_message', payload);
    setMessages((prev) => [...prev, { id: Date.now(), ...payload }]);
    setInput('');
  };

  const handleTypingStatus = (value) => {
    setInput(value);
    if (socket) {
      socket.emit('typing', { room: consultationId, isTyping: value.trim().length > 0 });
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 px-4 py-10 text-white">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-700 bg-slate-900/70 p-5 shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-slate-700 pb-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">Live consultation</p>
            <h1 className="mt-1 text-2xl font-bold">Room {consultationId}</h1>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${isConnected ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
            {isConnected ? 'Connected' : 'Connecting'}
          </span>
        </div>

        <div className="mb-4 h-[420px] space-y-3 overflow-y-auto rounded-xl bg-slate-950/70 p-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                message.sender === 'me' ? 'ml-auto bg-cyan-600 text-white' : 'bg-slate-800 text-slate-100'
              }`}
            >
              {message.text}
            </div>
          ))}
        </div>

        <div className="mb-3 text-xs text-slate-400">{typing ? 'Someone is typing…' : 'Ready to send message'}</div>

        <div className="flex gap-3">
          <input
            value={input}
            onChange={(e) => handleTypingStatus(e.target.value)}
            placeholder="Type your message"
            className="flex-1 rounded-xl border border-slate-600 bg-slate-950 px-4 py-3 text-sm outline-none ring-0 transition focus:border-cyan-500"
          />
          <button
            onClick={sendMessage}
            disabled={!canSend}
            className="rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

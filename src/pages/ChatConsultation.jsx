import { useEffect, useRef, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Send, Video, Phone, MoreVertical, Circle, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useSocket } from '../hooks/useSocket';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import Navbar from '../components/common/Navbar';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import toast from 'react-hot-toast';

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function ChatConsultation() {
  const { consultationId } = useParams();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket(consultationId);
  const { user } = useAuthStore();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typingPeer, setTypingPeer] = useState(false);
  const [expertInfo, setExpertInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [consultation, setConsultation] = useState(null);
  const [showEndModal, setShowEndModal] = useState(false);
  const [ending, setEnding] = useState(false);
  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Fetch messages and expert context
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        // Load consultation details
        const { data: consultData } = await api.get(`/consultations/${consultationId}`);
        setConsultation(consultData);

        // Load messages
        const { data: msgData } = await api.get(`/consultations/${consultationId}/messages`);
        setMessages([
          { id: 'welcome', sender: 'system', text: 'Your consultation room is live. Share updates or ask for guidance.', createdAt: new Date().toISOString() },
          ...msgData.map((m) => ({
            id: m.id,
            sender: m.senderId === user?.id ? 'me' : 'other',
            text: m.content,
            createdAt: m.createdAt,
          })),
        ]);
      } catch {
        setMessages([{
          id: 'welcome',
          sender: 'system',
          text: 'This consultation room could not be loaded. Make sure it is active.',
          createdAt: new Date().toISOString(),
        }]);
      } finally {
        setLoading(false);
      }

      // Try to load expert info from consultations list
      try {
        const [{ data: consultList }, { data: expertList }] = await Promise.all([
          api.get('/consultations/'),
          api.get('/experts/'),
        ]);
        const consult = consultList.find((c) => String(c.id) === String(consultationId));
        if (consult) {
          const expert = expertList.find((e) => e.id === consult.expertId);
          if (expert) setExpertInfo(expert);
        }
      } catch { /* silently fail */ }
    };
    load();
  }, [consultationId, user?.id]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingPeer]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return undefined;

    const handleMessage = (payload) => {
      if (payload.sender === 'me' || (payload.senderId && payload.senderId === user?.id)) return;
      setMessages((prev) => [...prev, {
        id: payload.id || Date.now(),
        sender: 'other',
        text: payload.text || payload.content,
        createdAt: new Date().toISOString(),
      }]);
    };

    const handleTyping = (payload) => {
      if (payload?.senderId === user?.id) return;
      setTypingPeer(Boolean(payload?.isTyping));
    };

    socket.on('chat_message', handleMessage);
    socket.on('typing', handleTyping);
    return () => {
      socket.off('chat_message', handleMessage);
      socket.off('typing', handleTyping);
    };
  }, [socket, user?.id]);

  const canSend = useMemo(() => input.trim().length > 0 && !loading && !ending && consultation?.status !== 'completed', [input, loading, ending, consultation]);

  const sendMessage = async () => {
    if (!canSend) return;
    const text = input.trim();
    setInput('');
    // Stop typing indicator
    socket?.emit('typing', { room: consultationId, senderId: user?.id, isTyping: false });

    const optimistic = { id: Date.now(), sender: 'me', text, createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const { data } = await api.post(`/consultations/${consultationId}/messages`, { content: text });
      if (socket && isConnected) {
        socket?.emit('chat_message', {
          room: consultationId,
          sender: 'me',
          senderId: user?.id,
          id: data.id,
          text,
        });
      }
      // Update the optimistic message id
      setMessages((prev) => prev.map((m) => m.id === optimistic.id ? { ...m, id: data.id } : m));
    } catch {
      setMessages((prev) => [...prev, {
        id: Date.now(),
        sender: 'system',
        text: 'Message could not be sent.',
        createdAt: new Date().toISOString(),
      }]);
    }
  };

  const handleInputChange = (value) => {
    setInput(value);
    if (!socket) return;
    socket.emit('typing', { room: consultationId, senderId: user?.id, isTyping: value.trim().length > 0 });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', { room: consultationId, senderId: user?.id, isTyping: false });
    }, 2000);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleEndConsultation = async () => {
    setEnding(true);
    try {
      await api.patch(`/consultations/${consultationId}/status`, null, { params: { status: 'completed' } });
      toast.success('Consultation ended');
      setShowEndModal(false);
      // Add system message
      setMessages((prev) => [...prev, {
        id: Date.now(),
        sender: 'system',
        text: 'Consultation has been ended. Thank you for using HealthAI!',
        createdAt: new Date().toISOString(),
      }]);
      // Disable input
      setInput('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not end consultation');
    } finally {
      setEnding(false);
    }
  };

  // Group messages by date for date separators
  const groupedMessages = useMemo(() => {
    const groups = [];
    let lastDate = null;
    messages.forEach((m) => {
      const dateLabel = formatDate(m.createdAt);
      if (dateLabel !== lastDate) {
        groups.push({ type: 'date', label: dateLabel, id: `date-${m.id}` });
        lastDate = dateLabel;
      }
      groups.push({ type: 'message', ...m });
    });
    return groups;
  }, [messages]);

  const isExpert = String(user?.role).toLowerCase() === 'expert';
  const isActive = consultation?.status === 'active' || consultation?.status === 'paid';

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="md:pl-64 flex flex-col flex-1">

        {/* Chat Header */}
        <div className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/90 border-b border-white/[0.06] px-4 md:px-6 py-3 flex items-center gap-3">
          <button
            onClick={() => navigate('/consult')}
            className="p-2 glass rounded-xl hover:bg-white/10 transition-all flex-shrink-0"
            aria-label="Back to consultations"
          >
            <ArrowLeft size={18} />
          </button>

          {expertInfo ? (
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500/40 to-accent-500/40 border border-primary-500/30 flex items-center justify-center font-bold text-sm flex-shrink-0">
                {expertInfo.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{expertInfo.name}</p>
                <p className="text-xs text-primary-400 truncate">{expertInfo.specialty}</p>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-500 uppercase tracking-widest">Live Consultation</p>
              <p className="font-semibold text-sm">Room #{consultationId}</p>
            </div>
          )}

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${
              isConnected
                ? 'bg-green-500/15 text-green-300 border border-green-500/25'
                : 'bg-gray-700/50 text-gray-400 border border-gray-600/30'
            }`}>
              <Circle size={6} className={isConnected ? 'fill-green-400' : 'fill-gray-500'} />
              {isConnected ? 'Connected' : 'Reconnecting…'}
            </span>
            
            {/* End consultation button for experts or active consultations */}
            {(isExpert || isActive) && (
              <Button
                variant="danger"
                size="sm"
                icon={X}
                onClick={() => setShowEndModal(true)}
                disabled={ending}
                className="hidden sm:flex"
              >
                End
              </Button>
            )}
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4 space-y-1" style={{ minHeight: 0 }}>
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="w-6 h-6 rounded-full border-2 border-primary-500/40 border-t-primary-400 animate-spin" />
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {groupedMessages.map((item) => {
                if (item.type === 'date') {
                  return (
                    <div key={item.id} className="flex items-center gap-3 py-3">
                      <div className="flex-1 h-px bg-white/[0.06]" />
                      <span className="text-xs text-gray-500 font-medium px-2">{item.label}</span>
                      <div className="flex-1 h-px bg-white/[0.06]" />
                    </div>
                  );
                }

                if (item.sender === 'system') {
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-center my-2"
                    >
                      <span className="text-xs text-gray-500 bg-white/[0.04] border border-white/[0.07] px-3 py-1.5 rounded-full text-center max-w-sm">
                        {item.text}
                      </span>
                    </motion.div>
                  );
                }

                const isMe = item.sender === 'me';
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.18 }}
                    className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    {!isMe && expertInfo && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500/30 to-accent-500/30 border border-primary-500/20 flex items-center justify-center text-xs font-bold flex-shrink-0 mb-0.5">
                        {expertInfo.name.charAt(0)}
                      </div>
                    )}
                    <div className={`max-w-[75%] ${isMe ? 'items-end' : 'items-start'} flex flex-col gap-0.5`}>
                      <div
                        className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                          isMe
                            ? 'bg-gradient-to-br from-primary-500 to-accent-600 text-white rounded-br-sm shadow-glow'
                            : 'bg-white/[0.07] border border-white/[0.08] text-gray-100 rounded-bl-sm'
                        }`}
                      >
                        {item.text}
                      </div>
                      {item.createdAt && (
                        <span className="text-[10px] text-gray-600 px-1">
                          {formatTime(item.createdAt)}
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}

          {/* Typing indicator */}
          <AnimatePresence>
            {typingPeer && (
              <motion.div
                key="typing"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="flex items-end gap-2"
              >
                {expertInfo && (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500/30 to-accent-500/30 border border-primary-500/20 flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {expertInfo.name.charAt(0)}
                  </div>
                )}
                <div className="bg-white/[0.07] border border-white/[0.08] px-4 py-2.5 rounded-2xl rounded-bl-sm flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:300ms]" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={bottomRef} />
        </div>

        {/* Input area */}
        <div className="border-t border-white/[0.06] bg-dark-900/80 backdrop-blur-xl px-4 md:px-6 py-3">
          <div className="flex gap-2 items-end max-w-4xl mx-auto">
            <div className="flex-1 relative">
              <textarea
                value={input}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isConnected ? 'Type a message… (Enter to send)' : 'Connecting to room…'}
                disabled={loading || ending || consultation?.status === 'completed'}
                rows={1}
                className="w-full input-field resize-none py-3 pr-4 leading-relaxed max-h-32 overflow-y-auto"
                style={{ minHeight: '48px' }}
              />
              {consultation?.status === 'completed' && (
                <div className="absolute bottom-full left-0 right-0 mb-2 text-center text-xs text-gray-500 bg-dark-900/90 backdrop-blur px-3 py-1.5 rounded-lg border border-white/[0.06]">
                  This consultation has ended. You can no longer send messages.
                </div>
              )}
            </div>
            <motion.button
              onClick={sendMessage}
              disabled={!canSend || ending || consultation?.status === 'completed'}
              whileTap={{ scale: 0.93 }}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all flex-shrink-0 ${
                canSend && !ending && consultation?.status !== 'completed'
                  ? 'bg-gradient-to-br from-primary-500 to-accent-600 text-white shadow-glow hover:shadow-glow-lg'
                  : 'bg-white/[0.05] text-gray-600 cursor-not-allowed'
              }`}
            >
              <Send size={18} />
            </motion.button>
          </div>
        </div>
      </div>

      {/* End Consultation Modal */}
      <Modal
        isOpen={showEndModal}
        onClose={() => setShowEndModal(false)}
        title="End Consultation"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 glass rounded-xl">
            <div className="w-10 h-10 rounded-full bg-yellow-500/20 border border-yellow-500/30 flex items-center justify-center flex-shrink-0">
              <AlertCircle size={20} className="text-yellow-400" />
            </div>
            <div>
              <p className="font-semibold">End this consultation?</p>
              <p className="text-sm text-gray-400">This will mark the consultation as completed. You won't be able to send messages afterward.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setShowEndModal(false)} className="flex-1">
              Cancel
            </Button>
            <Button
              variant="danger"
              icon={CheckCircle2}
              onClick={handleEndConsultation}
              disabled={ending}
              className="flex-1"
            >
              {ending ? 'Ending…' : 'End Consultation'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

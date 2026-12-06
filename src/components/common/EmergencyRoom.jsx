import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, PhoneOff, MapPin, Send, X, Circle as CircleIcon, Wifi, WifiOff, ArrowLeft, AlertCircle } from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../hooks/useSocket';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const patientIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

const expertIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

function formatMsgTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function EmergencyRoom({ requestId, onClose }) {
  const room = `emergency-${requestId}`;
  const { socket, isConnected } = useSocket(room);
  const { user } = useAuthStore();
  const [details, setDetails] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [callActive, setCallActive] = useState(false);
  const [incomingOffer, setIncomingOffer] = useState(null);
  const peerRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const localStreamRef = useRef(null);
  const bottomRef = useRef(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const load = async () => {
    try {
      const [roomResult, messageResult] = await Promise.all([
        api.get(`/emergency/${requestId}/room`),
        api.get(`/emergency/${requestId}/messages`),
      ]);
      setDetails(roomResult.data);
      setMessages(messageResult.data.map((m) => ({
        ...m,
        mine: m.senderId === user?.id,
        createdAt: m.createdAt,
      })));
    } catch (error) {
      // Emergency no longer accepted (completed/cancelled) - auto close
      if (error.response?.status === 409) {
        onClose();
      }
      setDetails(null);
    }
  };

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 3000);
    return () => window.clearInterval(timer);
  }, [requestId, user?.id]);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!socket) return undefined;

    const onMessage = (payload) => {
      if (payload.senderId === user?.id) return;
      setMessages((prev) => {
        if (payload.id && prev.some((m) => m.id === payload.id)) return prev;
        return [...prev, {
          id: payload.id || Date.now(),
          senderId: payload.senderId,
          content: payload.content,
          mine: false,
          createdAt: new Date().toISOString(),
        }];
      });
    };

    const onLocation = (payload) => {
      setDetails((old) => old ? {
        ...old,
        ...(payload.role === 'expert'
          ? { expert: { ...old.expert, lat: payload.lat, lng: payload.lng } }
          : { patient: { ...old.patient, lat: payload.lat, lng: payload.lng } }),
      } : old);
    };

    const onOffer = (payload) => setIncomingOffer(payload);
    const onAnswer = async (payload) => {
      if (peerRef.current && payload.offer) await peerRef.current.setRemoteDescription(payload.offer);
    };
    const onIce = async (payload) => {
      if (peerRef.current && payload.candidate) await peerRef.current.addIceCandidate(payload.candidate);
    };
    const onEnd = () => endCall(false);

    socket.on('chat_message', onMessage);
    socket.on('emergency_location', onLocation);
    socket.on('emergency_call_offer', onOffer);
    socket.on('emergency_call_answer', onAnswer);
    socket.on('emergency_ice_candidate', onIce);
    socket.on('emergency_call_end', onEnd);

    return () => {
      socket.off('chat_message', onMessage);
      socket.off('emergency_location', onLocation);
      socket.off('emergency_call_offer', onOffer);
      socket.off('emergency_call_answer', onAnswer);
      socket.off('emergency_ice_candidate', onIce);
      socket.off('emergency_call_end', onEnd);
    };
  }, [socket, user?.id]);

  const sendText = async () => {
    const content = text.trim();
    if (!content || !isConnected) return;
    setText('');
    const optimisticId = Date.now();
    setMessages((prev) => [...prev, {
      id: optimisticId,
      senderId: user?.id,
      content,
      mine: true,
      createdAt: new Date().toISOString(),
    }]);
    try {
      const { data } = await api.post(`/emergency/${requestId}/messages`, { content });
      const payload = { id: data.id, senderId: data.senderId, content: data.content, room };
      socket?.emit('chat_message', payload);
      setMessages((prev) => prev.map((m) => m.id === optimisticId ? { ...m, id: data.id } : m));
    } catch (_) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
    }
  };

  const shareLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      await api.patch(`/emergency/${requestId}/location`, { lat: coords.latitude, lng: coords.longitude });
      const role = details?.patient?.id === user?.id ? 'patient' : 'expert';
      socket?.emit('emergency_location', { room, role, lat: coords.latitude, lng: coords.longitude });
    });
  };

  const createPeer = () => {
    const peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    peer.onicecandidate = ({ candidate }) => {
      if (candidate) socket?.emit('emergency_ice_candidate', { room, candidate });
    };
    peer.ontrack = (event) => {
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = event.streams[0];
    };
    peerRef.current = peer;
    return peer;
  };

  const startCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      const peer = createPeer();
      stream.getTracks().forEach((track) => peer.addTrack(track, stream));
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      socket?.emit('emergency_call_offer', { room, offer });
      setCallActive(true);
    } catch (_) {
      setCallActive(false);
    }
  };

  const answerCall = async () => {
    if (!incomingOffer) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      const peer = createPeer();
      stream.getTracks().forEach((track) => peer.addTrack(track, stream));
      await peer.setRemoteDescription(incomingOffer.offer);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      socket?.emit('emergency_call_answer', { room, offer: answer });
      setIncomingOffer(null);
      setCallActive(true);
    } catch (_) {}
  };

  const endCall = (notify = true) => {
    peerRef.current?.close();
    peerRef.current = null;
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    setIncomingOffer(null);
    setCallActive(false);
    if (notify) socket?.emit('emergency_call_end', { room });
  };

  const endEmergency = async (status) => {
    try {
      await api.patch(`/emergency/${requestId}/status`, { status });
      toast.success(`Emergency marked as ${status}`);
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not end emergency');
    }
  };

  if (!details) return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="card max-w-sm w-full text-center space-y-4"
      >
        <div className="w-12 h-12 mx-auto rounded-full border-2 border-primary-500/40 border-t-primary-400 animate-spin" />
        <p className="text-sm text-gray-400">Emergency room opens after the expert accepts the request.</p>
        <button onClick={onClose} className="btn-secondary w-full">Close</button>
      </motion.div>
    </div>
  );

  const patient = details.patient;
  const expert = details.expert;
  const isExpert = details?.expert?.id === user?.id;
  const center = patient.lat && patient.lng
    ? [patient.lat, patient.lng]
    : [expert.lat || 19.076, expert.lng || 72.877];

  return (
    <div className="fixed inset-0 z-50 bg-dark-900/95 backdrop-blur-xl overflow-y-auto">
      <div className="max-w-6xl mx-auto p-3 md:p-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 glass rounded-xl hover:bg-white/10 transition-all"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs text-green-400 font-medium uppercase tracking-widest">Emergency #{requestId}</span>
                <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${
                  isConnected ? 'bg-green-500/15 text-green-300' : 'bg-gray-700/50 text-gray-400'
                }`}>
                  {isConnected ? <Wifi size={10} /> : <WifiOff size={10} />}
                  {isConnected ? 'Live' : 'Reconnecting'}
                </span>
              </div>
              <h2 className="font-bold text-xl">Secure Response Room</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 glass rounded-xl hover:bg-white/10 transition-all"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid lg:grid-cols-[1fr_380px] gap-4">
          {/* Map */}
          <div className="card !p-0 h-[280px] md:h-[420px] overflow-hidden rounded-2xl">
            <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }} zoomControl={false}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
              {patient.lat && patient.lng && (
                <>
                  <Marker position={[patient.lat, patient.lng]} icon={patientIcon}>
                    <Popup>{patient.name || 'Patient'} — your location</Popup>
                  </Marker>
                  <Circle center={[patient.lat, patient.lng]} radius={500}
                    pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.08 }} />
                </>
              )}
              {expert.lat && expert.lng && (
                <Marker position={[expert.lat, expert.lng]} icon={expertIcon}>
                  <Popup>{expert.name || 'Expert'} — doctor location</Popup>
                </Marker>
              )}
            </MapContainer>
          </div>

          {/* Chat panel */}
          <div className="card flex flex-col" style={{ minHeight: 420 }}>
            {/* Action buttons */}
            <div className="flex gap-2 mb-3">
              <button
                onClick={shareLocation}
                className="btn-secondary flex-1 !py-2 text-xs flex items-center justify-center gap-1.5"
              >
                <MapPin size={13} /> Share Location
              </button>
              {!callActive ? (
                <button
                  onClick={startCall}
                  className="btn-primary flex-1 !py-2 text-xs flex items-center justify-center gap-1.5"
                >
                  <Phone size={13} /> Start Call
                </button>
              ) : (
                <button
                  onClick={() => endCall(true)}
                  className="flex-1 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                >
                  <PhoneOff size={13} /> End Call
                </button>
              )}
              {isExpert && details?.status === 'accepted' && (
                <button
                  onClick={() => endEmergency('completed')}
                  className="flex-1 py-2 rounded-xl bg-green-500 hover:bg-green-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                >
                  <AlertCircle size={13} /> End Emergency
                </button>
              )}
              {details?.status === 'accepted' && (
                <button
                  onClick={() => endEmergency('cancelled')}
                  className="flex-1 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                >
                  <AlertCircle size={13} /> Cancel
                </button>
              )}
            </div>

            {/* Incoming call banner */}
            <AnimatePresence>
              {incomingOffer && (
                <motion.button
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  onClick={answerCall}
                  className="mb-3 py-2.5 rounded-xl bg-green-500 hover:bg-green-400 text-dark-900 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <Phone size={16} className="animate-pulse" /> Accept Incoming Call
                </motion.button>
              )}
            </AnimatePresence>

            <audio ref={remoteAudioRef} autoPlay />

            {/* Messages */}
            <div className="flex-1 space-y-2 overflow-y-auto mb-3 pr-1" style={{ maxHeight: 280 }}>
              {messages.length === 0 && (
                <div className="flex items-center justify-center h-20 text-gray-600 text-xs">
                  No messages yet. Start the conversation.
                </div>
              )}
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex flex-col gap-0.5 ${m.mine ? 'items-end' : 'items-start'}`}
                >
                  <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                    m.mine
                      ? 'bg-gradient-to-br from-primary-500 to-accent-600 text-white rounded-br-sm'
                      : 'bg-white/[0.07] border border-white/[0.08] text-gray-100 rounded-bl-sm'
                  }`}>
                    {m.content}
                  </div>
                  {m.createdAt && (
                    <span className="text-[10px] text-gray-600 px-1">{formatMsgTime(m.createdAt)}</span>
                  )}
                </motion.div>
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="flex gap-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendText()}
                placeholder={isConnected ? 'Type a message…' : 'Connecting…'}
                disabled={!isConnected}
                className="input-field flex-1 !py-2.5 text-sm"
              />
              <button
                onClick={sendText}
                disabled={!isConnected || !text.trim()}
                className="btn-primary !px-3 !py-2.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Participant info */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="glass p-3 rounded-xl flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center text-xs font-bold flex-shrink-0">
              {(patient.name || 'P').charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500">Patient</p>
              <p className="text-sm font-semibold truncate">{patient.name || 'Patient'}</p>
            </div>
          </div>
          <div className="glass p-3 rounded-xl flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-xs font-bold flex-shrink-0">
              {(expert.name || 'E').charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500">Expert</p>
              <p className="text-sm font-semibold truncate">{expert.name || 'Expert'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

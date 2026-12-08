import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Video, Mic, MicOff, VideoOff, PhoneOff,
  MessageSquare, MoreVertical, Users, Clock, Calendar, ChevronRight
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Button from '../components/common/Button';
import { formatRelative, formatDuration, formatCurrency } from '../utils/formatters';
import api from '../api/axios';

function VideoCallUI({ expert, onEnd }) {
  const [micOn,  setMicOn]  = useState(true);
  const [camOn,  setCamOn]  = useState(true);
  const [time,   setTime]   = useState(0);

  // Fix: use useEffect (not useState) for the call timer
  useEffect(() => {
    const t = setInterval(() => setTime((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-50 bg-dark-900 flex flex-col">
      {/* Video area */}
      <div className="flex-1 relative bg-gradient-to-br from-dark-800 to-dark-900 flex items-center justify-center">
        {/* Remote video (expert) */}
        <div className="w-full h-full flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="w-28 h-28 rounded-full bg-gradient-to-br from-primary-500/40 to-accent-500/40 border-4 border-primary-500/30 flex items-center justify-center text-5xl mx-auto animate-pulse-slow">
              {expert.name.charAt(0)}
            </div>
            <p className="text-xl font-bold">{expert.name}</p>
            <p className="text-gray-400">{expert.specialty}</p>
            <div className="flex items-center justify-center gap-2 text-green-400 text-sm">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Connected · {fmt(time)}
            </div>
          </div>
        </div>

        {/* Self preview */}
        <div className="absolute bottom-6 right-6 w-32 h-20 glass rounded-xl flex items-center justify-center border border-white/10 overflow-hidden">
          {camOn ? (
            <div className="w-full h-full bg-gradient-to-br from-blue-900/40 to-dark-800 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500/40 to-accent-500/40 flex items-center justify-center text-sm font-bold">
                Me
              </div>
            </div>
          ) : (
            <VideoOff size={18} className="text-gray-500" />
          )}
        </div>

        {/* Top bar */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <div className="glass px-4 py-2 rounded-xl flex items-center gap-2 text-sm">
            <Clock size={14} className="text-primary-400" />
            <span className="font-mono font-semibold">{fmt(time)}</span>
          </div>
          <button className="glass p-2.5 rounded-xl hover:bg-white/10 transition-colors">
            <MoreVertical size={18} />
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="glass border-t border-white/[0.08] px-6 py-4 flex items-center justify-center gap-4">
        <button
          onClick={() => setMicOn((v) => !v)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${micOn ? 'glass hover:bg-white/10' : 'bg-red-500/80'}`}
        >
          {micOn ? <Mic size={20} /> : <MicOff size={20} />}
        </button>
        <button
          onClick={() => setCamOn((v) => !v)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${camOn ? 'glass hover:bg-white/10' : 'bg-red-500/80'}`}
        >
          {camOn ? <Video size={20} /> : <VideoOff size={20} />}
        </button>
        <button
          onClick={onEnd}
          className="w-16 h-12 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all shadow-glow-red"
        >
          <PhoneOff size={20} />
        </button>
        <button className="w-12 h-12 rounded-full glass hover:bg-white/10 flex items-center justify-center transition-all">
          <MessageSquare size={20} />
        </button>
        <button className="w-12 h-12 rounded-full glass hover:bg-white/10 flex items-center justify-center transition-all">
          <Users size={20} />
        </button>
      </div>
    </div>
  );
}

export default function ConsultationPage() {
  const { expertId } = useParams();
  const navigate = useNavigate();
  const [activeCall, setActiveCall] = useState(null);
  const [routeExpert, setRouteExpert] = useState(null);
  const [consultations, setConsultations] = useState([]);
  const [experts, setExperts] = useState({});
  const [loading, setLoading] = useState(true);

  // Fetch real consultations and expert map
  useEffect(() => {
    const load = async () => {
      try {
        const [{ data: consultList }, { data: expertList }] = await Promise.all([
          api.get('/consultations/'),
          api.get('/experts/'),
        ]);
        const expertMap = {};
        expertList.forEach((e) => { expertMap[e.id] = e; });
        setExperts(expertMap);
        setConsultations(consultList);
      } catch {
        setConsultations([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // If navigated here from ExpertsPage with an expertId, start call
  useEffect(() => {
    if (!expertId) return;
    api.get('/experts/').then(({ data }) => {
      const expert = data.find((item) => String(item.id) === String(expertId));
      if (expert) {
        setRouteExpert(expert);
        setActiveCall({ expertId: expert.id });
      }
    }).catch(() => {});
  }, [expertId]);

  if (activeCall) {
    const expert = routeExpert || experts[activeCall.expertId] || {};
    return <VideoCallUI expert={{ name: expert.name || 'Expert', specialty: expert.specialty || 'Health Expert' }} onEnd={() => setActiveCall(null)} />;
  }

  const upcoming = consultations.filter((c) => c.status === 'paid' || c.status === 'active');
  const past     = consultations.filter((c) => c.status === 'completed');

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="md:pl-64 pb-24 md:pb-8">
        <header className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/80 border-b border-white/[0.06] px-5 md:px-8 py-4">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-xl font-bold">Consultations</h1>
            <p className="text-sm text-gray-400">Your booked and past consultations</p>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-5 md:px-8 py-6 space-y-8">

          {/* Upcoming */}
          <section>
            <h2 className="font-semibold text-gray-300 mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Active Consultations
            </h2>
            {loading ? (
              <div className="glass p-6 rounded-2xl text-center text-gray-500 text-sm animate-pulse">Loading…</div>
            ) : upcoming.length === 0 ? (
              <div className="glass p-6 rounded-2xl text-center text-gray-500 text-sm">
                No active consultations. <br />
                <Link to="/experts" className="text-primary-400 hover:underline mt-1 inline-block">Find an expert →</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {upcoming.map((c) => {
                  const expert = experts[c.expertId] || {};
                  return (
                    <motion.div
                      key={c.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="card flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500/30 to-accent-500/30 border border-primary-500/20 flex items-center justify-center font-bold flex-shrink-0">
                          {(expert.name || 'E').charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold">{expert.name || `Expert #${c.expertId}`}</p>
                          <p className="text-sm text-primary-400">{expert.specialty || 'Health Expert'}</p>
                          <p className="text-xs text-gray-500 mt-0.5 capitalize">{c.mode} · {c.status}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="badge bg-primary-500/10 text-primary-300 border border-primary-500/20">
                          {c.mode === 'video' ? '📹 Video' : c.mode === 'voice' ? '📞 Voice' : '💬 Chat'}
                        </span>
                        {c.mode === 'chat' ? (
                          <Button
                            size="sm"
                            icon={MessageSquare}
                            onClick={() => navigate(`/consult/${c.id}/chat`)}
                          >
                            Open Chat
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            icon={c.mode === 'video' ? Video : undefined}
                            onClick={() => setActiveCall(c)}
                          >
                            Join
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Past */}
          <section>
            <h2 className="font-semibold text-gray-300 mb-3">Past Consultations</h2>
            {loading ? (
              <div className="glass p-6 rounded-2xl text-center text-gray-500 text-sm animate-pulse">Loading…</div>
            ) : past.length === 0 ? (
              <div className="glass p-6 rounded-2xl text-center text-gray-500 text-sm">No past consultations yet.</div>
            ) : (
              <div className="space-y-3">
                {past.map((c) => {
                  const expert = experts[c.expertId] || {};
                  return (
                    <div key={c.id} className="card">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-700/60 to-gray-600/40 border border-white/10 flex items-center justify-center font-bold flex-shrink-0">
                            {(expert.name || 'E').charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold">{expert.name || `Expert #${c.expertId}`}</p>
                            <p className="text-sm text-gray-400">{expert.specialty || 'Health Expert'}</p>
                            <p className="text-xs text-gray-500 mt-0.5 capitalize">
                              {c.mode} · {formatCurrency(c.amount)}
                            </p>
                          </div>
                        </div>
                        <span className="badge bg-gray-500/15 text-gray-400 border border-gray-500/20 flex-shrink-0">Completed</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

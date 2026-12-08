import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Key, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Button from '../components/common/Button';
import { useAuthStore } from '../store/authStore';
import api from '../api/axios';

export default function ApiKeyDashboard() {
  const { user } = useAuthStore();
  const [keys, setKeys] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/auth/api-keys')
      .then(({ data }) => { setKeys(data); setLoading(false); })
      .catch((err) => {
        setError(err.response?.data?.detail || 'Failed to load API keys');
        setLoading(false);
      });
  }, []);

  const statusIcon = (val) => {
    if (val === 'not_set') return <AlertTriangle size={16} className="text-yellow-500" />;
    if (val === '***') return <XCircle size={16} className="text-gray-500" />;
    return <CheckCircle2 size={16} className="text-green-400" />;
  };

  const rows = [
    { label: 'Groq API Key',      key: 'groq_api_key',      desc: 'AI health tips & routine generation' },
    { label: 'Pinecone API Key',  key: 'pinecone_api_key',  desc: 'Vector memory & expert search' },
    { label: 'Razorpay Key ID',   key: 'razorpay_key_id',   desc: 'Payment processing' },
    { label: 'LiveKit API Key',   key: 'livekit_api_key',   desc: 'Emergency video calls' },
    { label: 'Google Maps Key',   key: 'google_maps_key',   desc: 'Emergency location map' },
    { label: 'SMTP User',         key: 'smtp_user',         desc: 'Email OTP delivery' },
    { label: 'JWT Secret',        key: 'jwt_secret',        desc: 'Session token signing' },
    { label: 'Google Client ID',  key: 'google_client_id',  desc: 'Google OAuth login' },
  ];

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="md:pl-64 pb-24 md:pb-8">
        <header className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/80 border-b border-white/[0.06] px-5 md:px-8 py-4">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold">API Key Dashboard</h1>
              <p className="text-sm text-gray-400">Manage and monitor your service API keys</p>
            </div>
            <Button
              icon={Shield}
              onClick={() => window.location.href = 'https://dashboard.render.com'}
              className="bg-primary-500 hover:bg-primary-600"
            >
              Open Render Dashboard
            </Button>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-5 md:px-8 py-6 space-y-5">

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-strong p-6 rounded-2xl border border-white/[0.06]"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-semibold text-gray-300 flex items-center gap-2">
                  <Key size={18} className="text-primary-400" />
                  Configured API Keys
                </h2>
                <p className="text-xs text-gray-500 mt-1">Keys are masked for security. Set missing keys in Render Dashboard.</p>
              </div>
              {error && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                  <AlertTriangle size={14} /> {error}
                </div>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-8 text-gray-500 text-sm">Loading API key status…</div>
            ) : (
              <div className="space-y-2">
                {rows.map((row) => {
                  const val = keys?.[row.key] || 'not_set';
                  const isSet = val !== 'not_set' && val !== '***';
                  return (
                    <div key={row.label} className="flex items-center justify-between p-3 glass rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-primary-500/10">
                          {statusIcon(val)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{row.label}</p>
                          <p className="text-xs text-gray-500">{row.desc}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-xs font-mono ${isSet ? 'text-green-400' : 'text-gray-500'}`}>
                          {isSet ? val : 'Not configured'}
                        </p>
                        {isSet ? (
                          <span className="text-[10px] text-green-400 flex items-center gap-1">
                            <CheckCircle2 size={10} className="text-green-400" /> Active
                          </span>
                        ) : (
                          <span className="text-[10px] text-yellow-500 flex items-center gap-1">
                            <AlertTriangle size={10} className="text-yellow-500" /> Missing
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-6 rounded-2xl"
          >
            <h2 className="font-semibold text-gray-300 mb-4">How to Set Missing Keys</h2>
            <ol className="list-decimal list-inside space-y-3 text-sm text-gray-400">
              <li className="flex gap-2">
                <span className="text-primary-400">1.</span>
                Go to <span className="font-mono text-xs bg-white/5 px-2 py-0.5 rounded">Render Dashboard → healthai-backend → Environment</span>
              </li>
              <li className="flex gap-2">
                <span className="text-primary-400">2.</span>
                Add each missing key (e.g. <span className="font-mono text-xs bg-white/5 px-2 py-0.5 rounded">GROQ_API_KEY</span>) with its value
              </li>
              <li className="flex gap-2">
                <span className="text-primary-400">3.</span>
                Click <span className="font-mono text-xs bg-white/5 px-2 py-0.5 rounded">Save Changes</span>, then <span className="font-mono text-xs bg-white/5 px-2 py-0.5 rounded">Manual Deploy → Deploy latest commit</span>
              </li>
              <li className="flex gap-2">
                <span className="text-primary-400">4.</span>
                Return here to verify keys show as <span className="text-green-400">Active</span>
              </li>
            </ol>
          </motion.div>

        </main>
      </div>
    </div>
  );
}

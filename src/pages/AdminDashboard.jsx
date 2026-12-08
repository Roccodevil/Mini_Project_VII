import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users, Stethoscope, TrendingUp, Wallet, Clock, Activity,
  Shield, List, ChevronRight, AlertCircle, CheckCircle2
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Button from '../components/common/Button';
import { useAuthStore } from '../store/authStore';
import api from '../api/axios';

const statRow = (label, value, color, Icon) => (
  <div className="glass-strong p-4 rounded-xl">
    <div className="flex items-center justify-between mb-2">
      <p className="text-xs font-medium text-gray-400">{label}</p>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-${color}/10`}>
        <Icon size={16} className={`text-${color}-400`} />
      </div>
    </div>
    <p className="text-2xl font-bold text-white">{value}</p>
  </div>
);

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [consults, setConsults] = useState([]);
  const [experts, setExperts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const load = async () => {
      try {
        const [s, u, c, e] = await Promise.all([
          api.get('/auth/admin/stats'),
          api.get('/auth/admin/users'),
          api.get('/auth/admin/consultations'),
          api.get('/auth/admin/experts'),
        ]);
        setStats(s.data);
        setUsers(u.data);
        setConsults(c.data);
        setExperts(e.data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load admin data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const tabs = [
    { key: 'overview', label: 'Overview', icon: Activity },
    { key: 'users',    label: 'Users',    icon: Users },
    { key: 'consults', label: 'Consultations', icon: Stethoscope },
    { key: 'experts',  label: 'Experts',  icon: Shield },
  ];

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="md:pl-64 pb-24 md:pb-8">
        <header className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/80 border-b border-white/[0.06] px-5 md:px-8 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold">Admin Dashboard</h1>
              <p className="text-sm text-gray-400">Manage users, consultations, and experts</p>
            </div>
            <span className="badge bg-primary-500/15 text-primary-300 border border-primary-500/20 px-3 py-1 rounded-full text-xs">
              Admin: {user?.name}
            </span>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-5 md:px-8 py-6 space-y-5">
          {error && (
            <div className="rounded-xl p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              <AlertCircle size={16} className="mr-2" /> {error}
            </div>
          )}

          {/* Tab selector */}
          <div className="flex gap-1">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === t.key
                    ? 'bg-primary-500 text-white shadow-glow'
                    : 'text-gray-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <t.icon size={14} className="mr-2" /> {t.label}
              </button>
            ))}
          </div>

          {/* ── OVERVIEW ── */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {statRow('Total Users', stats?.total_users ?? 0, 'primary', Users)}
              {statRow('Total Experts', stats?.total_experts ?? 0, 'accent', Stethoscope)}
              {statRow('Consultations', stats?.total_consultations ?? 0, 'primary', Clock)}
              {statRow('Paid Consults', stats?.paid_consultations ?? 0, 'green', Wallet)}
              {statRow('Revenue', `₹${stats?.total_revenue ?? 0}`, 'accent', Wallet)}
              {statRow('Online Experts', stats?.online_experts ?? 0, 'green', Activity)}
              {statRow('API Calls', stats?.api_calls_today ?? 0, 'primary', Activity)}
            </div>
          )}

          {/* ── USERS ── */}
          {activeTab === 'users' && (
            <div className="glass-strong rounded-xl overflow-hidden border border-white/[0.06]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/[0.06] text-xs text-gray-400">
                    <th className="pb-3 pl-4">ID</th>
                    <th className="pb-3 pl-4">Name</th>
                    <th className="pb-3 pl-4">Email</th>
                    <th className="pb-3 pl-4">Role</th>
                    <th className="pb-3 pl-4">Onboarded</th>
                    <th className="pb-3 pl-4">Status</th>
                    <th className="pb-3 pl-4">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {loading ? (
                    <tr><td colSpan={8} className="p-8 text-center text-gray-500">Loading users…</td></tr>
                  ) : users.length === 0 ? (
                    <tr><td colSpan={8} className="p-8 text-center text-gray-500">No users found.</td></tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id} className="text-sm">
                        <td className="pb-3 pl-4 text-gray-400">#{u.id}</td>
                        <td className="pb-3 pl-4 text-white">{u.name}</td>
                        <td className="pb-3 pl-4 text-gray-300">{u.email}</td>
                        <td className="pb-3 pl-4">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            u.role === 'expert' ? 'bg-accent-500/15 text-accent-300 border border-accent-500/20' : 'bg-primary-500/15 text-primary-300 border border-primary-500/20'
                          }`}>{u.role}</span>
                        </td>
                        <td className="pb-3 pl-4">
                          {u.onboarding_complete ? (
                            <CheckCircle2 size={12} className="text-green-400" />
                          ) : (
                            <AlertCircle size={12} className="text-yellow-500" />
                          )}
                        </td>
                        <td className="pb-3 pl-4">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            u.is_active ? 'bg-green-500/15 text-green-300 border border-green-500/20' : 'bg-red-500/15 text-red-300 border border-red-500/20'
                          }`}>{u.is_active ? 'Active' : 'Inactive'}</span>
                        </td>
                        <td className="pb-3 pl-4 text-gray-400">{u.created_at ? u.created_at.slice(0, 10) : '—'}</td>
                        <td className="pb-3 pl-4">
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete user ${u.name} (#${u.id})?`)) {
                                api.delete(`/auth/admin/users/${u.id}`)
                                  .then(() => { toast.success('User deleted'); window.location.reload(); })
                                  .catch((err) => toast.error(err.response?.data?.detail || 'Delete failed'));
                              }
                            }}
                            className="text-xs text-red-400 hover:text-red-300 underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ── CONSULTATIONS ── */}
          {activeTab === 'consults' && (
            <div className="glass-strong rounded-xl overflow-hidden border border-white/[0.06]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/[0.06] text-xs text-gray-400">
                    <th className="pb-3 pl-4">ID</th>
                    <th className="pb-3 pl-4">User</th>
                    <th className="pb-3 pl-4">Expert</th>
                    <th className="pb-3 pl-4">Mode</th>
                    <th className="pb-3 pl-4">Status</th>
                    <th className="pb-3 pl-4">Amount</th>
                    <th className="pb-3 pl-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {loading ? (
                    <tr><td colSpan={7} className="p-8 text-center text-gray-500">Loading consultations…</td></tr>
                  ) : consults.length === 0 ? (
                    <tr><td colSpan={7} className="p-8 text-center text-gray-500">No consultations found.</td></tr>
                  ) : (
                    consults.map((c) => (
                      <tr key={c.id} className="text-sm">
                        <td className="pb-3 pl-4 text-gray-400">#{c.id}</td>
                        <td className="pb-3 pl-4 text-white">User #{c.user_id}</td>
                        <td className="pb-3 pl-4 text-white">Expert #{c.expert_id}</td>
                        <td className="pb-3 pl-4 text-white">{c.mode}</td>
                        <td className="pb-3 pl-4">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            c.status === 'paid' || c.status === 'active'
                              ? 'bg-green-500/15 text-green-300 border border-green-500/20'
                              : c.status === 'completed'
                              ? 'bg-blue-500/15 text-blue-300 border border-blue-500/20'
                              : 'bg-gray-500/15 text-gray-300 border border-gray-500/20'
                          }`}>{c.status}</span>
                        </td>
                        <td className="pb-3 pl-4 text-gray-300">₹{c.amount}</td>
                        <td className="pb-3 pl-4 text-gray-400">{c.created_at ? c.created_at.slice(0, 10) : '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ── EXPERTS ── */}
          {activeTab === 'experts' && (
            <div className="glass-strong rounded-xl overflow-hidden border border-white/[0.06]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/[0.06] text-xs text-gray-400">
                    <th className="pb-3 pl-4">ID</th>
                    <th className="pb-3 pl-4">User</th>
                    <th className="pb-3 pl-4">Specialty</th>
                    <th className="pb-3 pl-4">Fee</th>
                    <th className="pb-3 pl-4">Rating</th>
                    <th className="pb-3 pl-4">Verified</th>
                    <th className="pb-3 pl-4">Online</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {loading ? (
                    <tr><td colSpan={8} className="p-8 text-center text-gray-500">Loading experts…</td></tr>
                  ) : experts.length === 0 ? (
                    <tr><td colSpan={8} className="p-8 text-center text-gray-500">No experts found.</td></tr>
                  ) : (
                    experts.map((e) => (
                      <tr key={e.id} className="text-sm">
                        <td className="pb-3 pl-4 text-gray-400">#{e.id}</td>
                        <td className="pb-3 pl-4 text-white">User #{e.user_id}</td>
                        <td className="pb-3 pl-4 text-white">{e.specialty}</td>
                        <td className="pb-3 pl-4 text-gray-300">₹{e.fee}</td>
                        <td className="pb-3 pl-4 text-gray-300">{e.rating}</td>
                        <td className="pb-3 pl-4">
                          {e.verified ? (
                            <CheckCircle2 size={12} className="text-green-400" />
                          ) : (
                            <AlertCircle size={12} className="text-yellow-500" />
                          )}
                        </td>
                        <td className="pb-3 pl-4">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            e.online ? 'bg-green-500/15 text-green-300 border border-green-500/20' : 'bg-gray-500/15 text-gray-300 border border-gray-500/20'
                          }`}>{e.online ? 'Online' : 'Offline'}</span>
                        </td>
                        <td className="pb-3 pl-4">
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete expert #${e.id}?`)) {
                                api.delete(`/auth/admin/experts/${e.id}`)
                                  .then(() => { toast.success('Expert deleted'); window.location.reload(); })
                                  .catch((err) => toast.error(err.response?.data?.detail || 'Delete failed'));
                              }
                            }}
                            className="text-xs text-red-400 hover:text-red-300 underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

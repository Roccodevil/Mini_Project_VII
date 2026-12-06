import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User, Mail, Phone, Weight, Ruler, Calendar, Edit2,
  Save, Target, Bell, Shield, ChevronRight, LogOut, Trash2
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuthStore } from '../store/authStore';
import { GOALS } from '../utils/constants';
import api from '../api/axios';

function NotificationToggle({ label, defaultValue }) {
  const [on, setOn] = useState(defaultValue);
  return (
    <div key={label} className="flex items-center justify-between p-3 glass-strong rounded-xl">
      <span className="text-sm">{label}</span>
      <button
        onClick={() => setOn((v) => !v)}
        className={`w-11 h-6 rounded-full transition-all duration-200 relative ${on ? 'bg-primary-500' : 'bg-white/10'}`}
      >
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200 ${on ? 'left-5.5' : 'left-0.5'}`}
          style={{ left: on ? '22px' : '2px' }}
        />
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name:   user?.name   || '',
    email:  user?.email  || '',
    phone:  '',
    age:    user?.age    || '',
    weight: user?.weight || '',
    height: user?.height || '',
  });

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    try {
      const { data } = await api.patch('/auth/profile', {
        name: form.name, phone: form.phone, age: form.age ? Number(form.age) : null,
        weight: form.weight ? Number(form.weight) : null, height: form.height ? Number(form.height) : null,
      });
      updateUser({ ...data.user, ...form });
      setEditing(false);
    } catch (error) {
      console.error(error);
    }
  };

  const downloadData = async () => {
    const response = await api.get('/auth/export', { responseType: 'blob' });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'healthai-my-data.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const goal = GOALS.find((g) => g.key === user?.goal);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="md:pl-64 pb-24 md:pb-8">
        <header className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/80 border-b border-white/[0.06] px-5 md:px-8 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
            <h1 className="text-xl font-bold">My Profile</h1>
            <Button
              variant={editing ? 'primary' : 'secondary'}
              size="sm"
              icon={editing ? Save : Edit2}
              onClick={editing ? handleSave : () => setEditing(true)}
            >
              {editing ? 'Save Changes' : 'Edit Profile'}
            </Button>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-5 md:px-8 py-6 space-y-5">

          {/* Avatar + name */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="card flex items-center gap-5"
          >
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500/40 to-accent-500/40 border-2 border-primary-500/30 flex items-center justify-center text-3xl font-bold flex-shrink-0">
                {user?.name?.charAt(0) || '?'}
              </div>
              {editing && (
                <button className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary-500 flex items-center justify-center shadow-glow">
                  <Edit2 size={12} />
                </button>
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold">{user?.name}</h2>
              <p className="text-gray-400 text-sm">{user?.email}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className="badge bg-primary-500/15 text-primary-300 border border-primary-500/20 capitalize">{user?.role}</span>
                {goal && <span className="badge bg-white/5 text-gray-300 border border-white/10">{goal.icon} {goal.label}</span>}
              </div>
            </div>
          </motion.div>

          {/* Personal details */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="card space-y-4">
            <h3 className="font-semibold flex items-center gap-2 text-sm text-gray-300">
              <User size={15} /> Personal Information
            </h3>
            {editing ? (
              <div className="space-y-3">
                <Input label="Full Name" icon={User} value={form.name} onChange={setField('name')} />
                <Input label="Email" type="email" icon={Mail} value={form.email} onChange={setField('email')} />
                <Input label="Phone" type="tel" icon={Phone} value={form.phone} onChange={setField('phone')} placeholder="+91 98765 43210" />
                <div className="grid grid-cols-3 gap-3">
                  <Input label="Age" type="number" icon={Calendar} value={form.age} onChange={setField('age')} />
                  <Input label="Weight (kg)" type="number" icon={Weight} value={form.weight} onChange={setField('weight')} />
                  <Input label="Height (cm)" type="number" icon={Ruler} value={form.height} onChange={setField('height')} />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Name',   value: user?.name },
                  { label: 'Email',  value: user?.email },
                  { label: 'Age',    value: user?.age ? `${user.age} years` : '—' },
                  { label: 'Weight', value: user?.weight ? `${user.weight} kg` : '—' },
                  { label: 'Height', value: user?.height ? `${user.height} cm` : '—' },
                  { label: 'Role',   value: user?.role },
                ].map(({ label, value }) => (
                  <div key={label} className="glass-strong p-3 rounded-xl">
                    <p className="text-xs text-gray-500 mb-0.5">{label}</p>
                    <p className="font-medium text-sm">{value || '—'}</p>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Health goal */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
            <h3 className="font-semibold flex items-center gap-2 text-sm text-gray-300 mb-3">
              <Target size={15} /> Health Goal
            </h3>
            {goal ? (
              <div className="glass-strong p-4 rounded-xl flex items-center gap-3">
                <span className="text-3xl">{goal.icon}</span>
                <div>
                  <p className="font-semibold">{goal.label}</p>
                  <p className="text-sm text-gray-400">{goal.desc}</p>
                </div>
                {editing && (
                  <button className="ml-auto text-primary-400 text-sm hover:underline">Change</button>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No goal set. Complete onboarding.</p>
            )}
          </motion.div>

          {/* Notifications */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card space-y-2">
            <h3 className="font-semibold flex items-center gap-2 text-sm text-gray-300 mb-3">
              <Bell size={15} /> Notification Preferences
            </h3>
            {[
              { label: 'Medicine reminders',  default: true },
              { label: 'Daily goal reminders', default: true },
              { label: 'Expert messages',      default: true },
              { label: 'Weekly progress report', default: false },
              { label: 'Health tips',          default: true },
            ].map(({ label, default: def }) => (
              <NotificationToggle key={label} label={label} defaultValue={def} />
            ))}
          </motion.div>

          {/* Account actions */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card space-y-2">
            <h3 className="font-semibold flex items-center gap-2 text-sm text-gray-300 mb-3">
              <Shield size={15} /> Account
            </h3>
            <button className="w-full flex items-center justify-between p-3 glass-strong rounded-xl hover:bg-white/[0.07] transition-all">
              <span className="text-sm">Change Password</span>
              <ChevronRight size={16} className="text-gray-500" />
            </button>
            <button
              onClick={downloadData}
              className="w-full flex items-center justify-between p-3 glass-strong rounded-xl hover:bg-white/[0.07] transition-all"
            >
              <span className="text-sm">Download My Data</span>
              <ChevronRight size={16} className="text-gray-500" />
            </button>
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-red-500/8 hover:bg-red-500/15 border border-red-500/15 transition-all"
            >
              <LogOut size={16} className="text-red-400" />
              <span className="text-sm text-red-400">Sign Out</span>
            </button>
            <button className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/8 border border-transparent hover:border-red-500/15 transition-all">
              <Trash2 size={16} className="text-gray-600" />
              <span className="text-sm text-gray-600">Delete Account</span>
            </button>
          </motion.div>
        </main>
      </div>
    </div>
  );
}

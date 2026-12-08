import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Phone, Activity, Shield, ChevronRight, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuthStore } from '../store/authStore';
import { sleep } from '../utils/mockData';
import api from '../api/axios';

export default function Register() {
  const [role,     setRole]     = useState('achiever');
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '',
  });

  const navigate  = useNavigate();
  const { login } = useAuthStore();

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/register', { name: form.name, email: form.email, password: form.password, role });
      toast.success("Account created! Let's set up your profile 🎉");
      login(res.data.user, res.data.token, res.data.user.role);
      navigate('/onboarding');
    } catch (error) {
      console.error(error);
      const detail = error.response?.data?.detail || error.response?.statusText || 'Unknown error';
      toast.error(`Failed to create account: ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* BG orbs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent-500/15 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-primary-700/20 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 shadow-glow mb-4">
            <Activity size={28} />
          </div>
          <h1 className="text-3xl font-bold gradient-text">Join HealthAI</h1>
          <p className="text-gray-400 mt-1 text-sm">Start your transformation today</p>
        </div>

        <div className="glass-strong p-8 rounded-3xl shadow-2xl">
          {/* Role tabs */}
          <div className="grid grid-cols-2 gap-2 mb-6 p-1 glass rounded-xl">
            {[
              { key: 'achiever', label: 'Achiever', icon: Activity },
              { key: 'expert',   label: 'Expert',   icon: Shield },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setRole(key)}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  role === key
                    ? 'bg-gradient-to-r from-primary-500 to-accent-500 text-white shadow-glow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full name"
              type="text"
              icon={User}
              placeholder="Arjun Sharma"
              value={form.name}
              onChange={setField('name')}
              required
            />
            <Input
              label="Email address"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              value={form.email}
              onChange={setField('email')}
              required
            />
            <Input
              label="Phone number"
              type="tel"
              icon={Phone}
              placeholder="+91 98765 43210"
              value={form.phone}
              onChange={setField('phone')}
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-300">Password</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                  <Lock size={16} />
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input-field pl-10 pr-10"
                  placeholder="Min 8 characters"
                  value={form.password}
                  onChange={setField('password')}
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <Input
              label="Confirm password"
              type="password"
              icon={Lock}
              placeholder="Repeat password"
              value={form.confirmPassword}
              onChange={setField('confirmPassword')}
              required
            />

            {role === 'expert' && (
              <div className="p-3 rounded-xl bg-accent-500/10 border border-accent-500/20 text-xs text-accent-300">
                📋 Expert accounts require verification. Our team will review and approve within 24 hours.
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full mt-2" icon={ChevronRight} iconRight>
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

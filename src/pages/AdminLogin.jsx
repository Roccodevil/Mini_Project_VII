import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Shield, ChevronRight, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuthStore } from '../store/authStore';
import api from '../api/axios';

export default function AdminLogin() {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: form.email,
        password: form.password,
        role: 'expert',
      });
      if (res.data.user.role !== 'expert') {
        toast.error('Admin access requires expert account');
        return;
      }
      login(res.data.user, res.data.token, res.data.user.role);
      toast.success('Welcome to Admin Panel 👋');
      navigate('/admin');
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.detail || 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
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
            <Shield size={28} />
          </div>
          <h1 className="text-3xl font-bold gradient-text">Admin Login</h1>
          <p className="text-gray-400 mt-1 text-sm">Expert admin access only</p>
        </div>

        <div className="glass-strong p-8 rounded-3xl shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email address"
              type="email"
              icon={Mail}
              placeholder="admin@healthai.app"
              value={form.email}
              onChange={setField('email')}
              required
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-300">Password</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                  <Lock size={16} />
                </span>
                <input
                  type="password"
                  className="input-field pl-10 pr-10"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={setField('password')}
                  required
                />
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full mt-2" icon={Shield} iconRight>
              Sign in to Admin
            </Button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Expert account required.{' '}
            <Link to="/login" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
              Regular login
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Activity, Shield, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuthStore } from '../store/authStore';
import { sleep } from '../utils/mockData';
import api from '../api/axios';
import { GOOGLE_CLIENT_ID } from '../utils/constants';

const BG_ORBS = [
  'absolute -top-32 -left-32 w-96 h-96 bg-primary-600/20 rounded-full blur-3xl',
  'absolute top-1/2 -right-32 w-80 h-80 bg-accent-500/15 rounded-full blur-3xl',
  'absolute -bottom-32 left-1/3 w-72 h-72 bg-primary-800/20 rounded-full blur-3xl',
];

export default function Login() {
  const [role,     setRole]     = useState('achiever');
  const [mode,     setMode]     = useState('password');
  const [showPass, setShowPass] = useState(false);
  const [otpSent,  setOtpSent]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [admin,    setAdmin]    = useState(false);
  const [form, setForm] = useState({ email: 'achiever@healthai.com', password: 'Health1234', otp: '' });
  const [googleLoaded, setGoogleLoaded] = useState(false);

  const navigate = useNavigate();
  const { mockLogin, login } = useAuthStore();

  const handleGoogleLogin = async (token) => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.post('/auth/google', { token, role });
      login(res.data.user, res.data.token, res.data.user.role);
      toast.success('Signed in with Google 👋');
      navigate(res.data.user.role === 'expert' ? '/expert-dashboard' : '/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkGoogle = () => {
      if (window.google?.accounts?.id) {
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (credentialResponse) => {
            const token = credentialResponse.credential;
            handleGoogleLogin(token);
          },
        });
        setGoogleLoaded(true);
      }
    };
    const timer = setInterval(checkGoogle, 200);
    setTimeout(() => clearInterval(timer), 10000);
    return () => clearInterval(timer);
  }, []);

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // ── Mock handlers (replace with real API calls) ──
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email: form.email, password: form.password, role });
      login(res.data.user, res.data.token, res.data.user.role);
      toast.success('Welcome back! 👋');
      navigate(admin ? '/admin' : role === 'expert' ? '/expert-dashboard' : '/');
    } catch (error) {
      console.error(error);
      toast.error(error.response?.status === 401
        ? 'Invalid email or password'
        : 'Unable to reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!form.email) return toast.error('Enter your email first');
    setLoading(true);
    await sleep(600);
    setOtpSent(true);
    toast.success('OTP sent! (use any 6 digits in demo)');
    setLoading(false);
  };

  const handleOtpVerify = async () => {
    if (form.otp.length < 4) return toast.error('Enter the OTP');
    setLoading(true);
    await sleep(600);
    mockLogin(role);
    toast.success('Logged in successfully!');
    navigate(role === 'expert' ? '/expert-dashboard' : '/');
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {BG_ORBS.map((c, i) => <div key={i} className={`${c} animate-pulse-slow pointer-events-none`} />)}

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 shadow-glow mb-4"
          >
            <Activity size={32} />
          </motion.div>
          <h1 className="text-3xl font-bold gradient-text">HealthAI</h1>
          <p className="text-gray-400 mt-1 text-sm">Your AI-powered health companion</p>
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
                onClick={() => { 
                  setRole(key); 
                  setAdmin(key === 'expert');
                  setForm((f) => ({ ...f, email: key === 'expert' ? 'expert@healthai.com' : 'achiever@healthai.com', password: key === 'expert' ? 'Expert1234' : 'Health1234' })); 
                }}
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

          {/* Admin toggle */}
          <div className="flex items-center gap-2 mb-6 p-1 glass rounded-lg">
            <input
              type="checkbox"
              checked={admin}
              onChange={() => {
                setAdmin((a) => !a);
                if (!admin) {
                  setForm({ email: 'expert@healthai.com', password: 'Expert1234', otp: '' });
                } else {
                  setForm({ email: 'achiever@healthai.com', password: 'Health1234', otp: '' });
                }
              }}
              className="rounded text-primary-400 focus:ring-primary-500"
            />
            <label className="text-sm text-gray-300 cursor-pointer flex items-center gap-1">
              Admin Portal (expert login → /admin)
            </label>
          </div>

          {/* Login mode toggle */}
          <div className="flex gap-1 mb-6 p-1 glass rounded-lg">
            {['password', 'otp'].map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setOtpSent(false); }}
                className={`flex-1 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
                  mode === m ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {m === 'otp' ? 'OTP Login' : 'Password'}
              </button>
            ))}
          </div>

          {/* Password form */}
          {mode === 'password' && (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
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
                    type={showPass ? 'text' : 'password'}
                    className="input-field pl-10 pr-10"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={setField('password')}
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
              <Button type="submit" loading={loading} className="w-full mt-2">
                Sign In
              </Button>
            </form>
          )}

          {/* OTP form */}
          {mode === 'otp' && (
            <div className="space-y-4">
              <Input
                label="Email address"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                value={form.email}
                onChange={setField('email')}
              />
              {!otpSent ? (
                <Button onClick={handleSendOtp} loading={loading} className="w-full">
                  Send OTP
                </Button>
              ) : (
                <>
                  <Input
                    label="Enter OTP"
                    type="text"
                    placeholder="6-digit code"
                    maxLength={6}
                    value={form.otp}
                    onChange={setField('otp')}
                  />
                  <Button onClick={handleOtpVerify} loading={loading} className="w-full">
                    Verify & Login
                  </Button>
                  <button
                    onClick={() => setOtpSent(false)}
                    className="text-xs text-gray-500 hover:text-gray-300 w-full text-center transition-colors"
                  >
                    Resend OTP
                  </button>
                </>
              )}
            </div>
          )}

          {/* Divider */}
          <div className="divider my-6">
            <span className="text-xs text-gray-500">or continue with</span>
          </div>

          {/* Google OAuth */}
          <button
            onClick={() => {
              if (!googleLoaded) {
                return toast.error('Google is still loading. Please wait a moment.');
              }
              google.accounts.id.prompt();
            }}
            disabled={!googleLoaded || loading}
            className="w-full glass glass-hover py-3 rounded-xl flex items-center justify-center gap-3 text-sm font-medium transition-all opacity-70 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            {googleLoaded ? 'Continue with Google' : 'Loading Google…'}
          </button>

          <p className="text-center text-sm text-gray-500 mt-5">
            No account?{' '}
            <Link to="/register" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
              Create one free
            </Link>
          </p>

          {/* Seeded account info */}
          <p className="text-xs text-gray-500 mt-4">
            🧪 <strong>Seeded accounts</strong><br />Achiever: <b>achiever@healthai.com</b> / <b>Health1234</b><br />Expert: <b>expert@healthai.com</b> / <b>Expert1234</b>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity, LayoutDashboard, Users, Calendar,
  MapPin, User, Stethoscope, Flame, LogOut, Bell
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useMemoryStore } from '../../store/memoryStore';
import api from '../../api/axios';

const achieverLinks = [
  { to: '/',          icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/experts',   icon: Users,           label: 'Experts' },
  { to: '/calendar',  icon: Calendar,         label: 'Calendar' },
  { to: '/emergency', icon: MapPin,           label: 'Emergency' },
  { to: '/profile',   icon: User,             label: 'Profile' },
];

const expertLinks = [
  { to: '/expert-dashboard', icon: Stethoscope,    label: 'Dashboard' },
  { to: '/calendar',         icon: Calendar,        label: 'Calendar' },
  { to: '/profile',          icon: User,            label: 'Profile' },
];

export default function Navbar() {
  const { user, role, token, logout } = useAuthStore();
  const { permanentMemory } = useMemoryStore();
  const { pathname } = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const links = role === 'expert' ? expertLinks : achieverLinks;

  useEffect(() => {
    let active = true;

    const fetchNotifications = async () => {
      if (token === 'mock-jwt-token') {
        if (active) {
          setNotifications([
            {
              id: 'welcome',
              title: 'Welcome to HealthAI',
              message: 'Your health updates, consultations, and reminders will appear here.',
              type: 'system',
              read: false,
              createdAt: null,
            },
          ]);
        }
        return;
      }

      try {
        const { data } = await api.get('/notifications/');
        if (active) setNotifications((data.items || []).map((item) => ({ ...item, read: false })));
      } catch {
        if (active) setNotifications([]);
      }
    };

    fetchNotifications();
    const timer = window.setInterval(fetchNotifications, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [role, token]);

  useEffect(() => {
    if (!dropdownOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!event.target.closest('[data-notification-ui]')) setDropdownOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setDropdownOpen(false);
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [dropdownOpen]);

  const toggleDropdown = () => setDropdownOpen((prev) => !prev);

  const unreadCount = notifications.filter((notification) => !notification.read).length;

  const markNotificationRead = (notificationId) => {
    setNotifications((items) => items.map((item) => (
      item.id === notificationId ? { ...item, read: true } : item
    )));
  };

  const formatNotificationTime = (createdAt) => {
    if (!createdAt) return '';
    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const notificationPanel = (mobile = false) => (
    <div
      className={mobile
        ? 'fixed top-16 left-3 right-3 z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-white/[0.12] bg-dark-800/95 shadow-2xl backdrop-blur-2xl'
        : 'absolute bottom-full left-0 mb-2 z-50 w-[280px] max-h-[420px] overflow-y-auto rounded-2xl border border-white/[0.12] bg-dark-800/95 shadow-2xl backdrop-blur-2xl'}
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
        <p className="font-semibold text-gray-100">Notifications</p>
        {unreadCount > 0 && (
          <span className="rounded-full bg-primary-500/20 px-2 py-0.5 text-[11px] font-semibold text-primary-300">
            {unreadCount} new
          </span>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-gray-500">No new notifications</p>
      ) : (
        <div className="p-2">
          {notifications.map((notification) => (
            <button
              type="button"
              key={notification.id}
              className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition-all ${
                !notification.read ? 'bg-primary-500/10 hover:bg-primary-500/15' : 'hover:bg-white/[0.05]'
              }`}
              onClick={() => markNotificationRead(notification.id)}
            >
              <div className="mt-1 flex-shrink-0">
                <div className={`h-2.5 w-2.5 rounded-full ${!notification.read ? 'bg-primary-400' : 'bg-gray-600'}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-100 break-words">{notification.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-gray-400 break-words">{notification.message}</p>
                {formatNotificationTime(notification.createdAt) && (
                  <p className="mt-1 text-[10px] text-gray-600">{formatNotificationTime(notification.createdAt)}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* ── DESKTOP SIDEBAR ── */}
      <aside className="hidden md:flex flex-col w-64 min-h-screen border-r border-white/[0.07] bg-dark-900/50 backdrop-blur-2xl fixed left-0 top-0 z-30">
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/[0.07]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-glow flex-shrink-0">
            <Activity size={20} />
          </div>
          <div>
            <span className="font-bold text-base gradient-text">HealthAI</span>
            <p className="text-[10px] text-gray-500 leading-none mt-0.5">
              {role === 'expert' ? 'Expert Portal' : 'Health Companion'}
            </p>
          </div>
        </div>

        {/* User chip */}
        <div className="mx-4 mt-4 p-3 glass rounded-xl flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500/40 to-accent-500/40 flex items-center justify-center text-sm font-bold border border-white/10 flex-shrink-0">
            {user?.name?.charAt(0) || '?'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{user?.name || 'User'}</p>
            <p className="text-[11px] text-gray-500 truncate capitalize">{role}</p>
          </div>
        </div>

        {/* Streak pill (achiever only) */}
        {role !== 'expert' && (
          <div className="mx-4 mt-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-orange-500/10 border border-orange-500/20">
              <Flame size={14} className="text-orange-400" />
              <span className="text-xs text-orange-300 font-semibold">
                {permanentMemory.streak} day streak!
              </span>
            </div>
          </div>
        )}

        {/* Nav links */}
        <nav className="flex-1 px-4 mt-6 space-y-1">
          {links.map(({ to, icon: Icon, label }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                  active
                    ? 'bg-gradient-to-r from-primary-500/20 to-accent-500/10 text-white border border-primary-500/25'
                    : 'text-gray-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon size={18} className={active ? 'text-primary-400' : 'text-gray-500 group-hover:text-gray-300'} />
                {label}
                {active && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-400"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Notifications & Logout */}
        <div className="p-4 border-t border-white/[0.07]">
          {/* Notification bell */}
          <div className="relative inline-block" data-notification-ui>
            <button
              type="button"
              aria-label="Open notifications"
              aria-expanded={dropdownOpen}
              onClick={toggleDropdown}
              className="relative flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-white hover:bg-white/[0.05] transition-all"
            >
              <Bell size={18} />
              <span>Notifications</span>
              {unreadCount > 0 && (
                <span className="ml-auto min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Dropdown menu */}
            {dropdownOpen && notificationPanel(false)}
          </div>

          {/* Logout button */}
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-red-300 hover:bg-red-500/10 transition-all mt-2"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── MOBILE NOTIFICATIONS ── */}
      <div className="md:hidden" data-notification-ui>
        <button
          type="button"
          aria-label="Open notifications"
          aria-expanded={dropdownOpen}
          onClick={toggleDropdown}
          className="fixed top-3 right-3 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.12] bg-dark-800/90 text-gray-300 shadow-lg backdrop-blur-xl"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-dark-900 bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>
        {dropdownOpen && notificationPanel(true)}
      </div>

      {/* ── MOBILE BOTTOM NAV ── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 glass rounded-none border-t border-white/[0.08] safe-area-bottom">
        <div className="flex w-full items-center justify-between px-1 py-2">
          {links.map(({ to, icon: Icon, label }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className="flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 py-1 relative"
              >
                <span className={`p-1.5 rounded-xl transition-all ${active ? 'bg-primary-500/20' : ''}`}>
                  <Icon
                    size={20}
                    className={active ? 'text-primary-400' : 'text-gray-500'}
                  />
                </span>
                <span className={`max-w-full truncate text-[9px] font-medium ${active ? 'text-primary-400' : 'text-gray-500'}`}>
                  {label}
                </span>
                {active && (
                  <motion.div
                    layoutId="mobile-nav-active"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-gradient-to-r from-primary-500 to-accent-500"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

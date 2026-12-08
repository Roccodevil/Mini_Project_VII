import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Stethoscope, Users, Calendar, TrendingUp, Star,
  ToggleLeft, MapPin, Clock, CheckCircle2, Video, FileText,
  ChevronRight, ChevronDown, Bell, Wallet, User, Save, PlusCircle, Shield, AlertCircle, CalendarPlus, CalendarX
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Button from '../components/common/Button';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { MOCK_CONSULTATIONS } from '../utils/mockData';
import { formatRelative, formatDuration, formatCurrency } from '../utils/formatters';
import api from '../api/axios';
import toast from 'react-hot-toast';
import EmergencyRoom from '../components/common/EmergencyRoom';

const MOCK_EARNINGS = {
  today:   1500,
  week:    8500,
  month:   32000,
  pending: 2000,
};

export default function ExpertDashboard() {
  const { user, updateUser } = useAuthStore();
  const navigate = useNavigate();
  const [travelMode, setTravelMode] = useState(false);
  const [activeTab,  setActiveTab]  = useState('appointments');
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', specialty: 'General Physician', bio: '', experienceYears: 12, fee: 500, phone: '', languages: 'English, Hindi', lat: '19.076', lng: '72.877' });
  const [clientReport, setClientReport] = useState(null);
  const [routineItems, setRoutineItems] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [roomRequestId, setRoomRequestId] = useState(null);
  const [availabilitySlots, setAvailabilitySlots] = useState([]);
  const [mySlots, setMySlots] = useState([]);
  const [newAvailability, setNewAvailability] = useState({ day_of_week: 0, start_time: '09:00', end_time: '17:00' });
  const [showGenerateSlots, setShowGenerateSlots] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    dailyReport: true,
    routineEditor: true,
  });

  const TABS = [
    { key: 'appointments', label: 'Appointments', icon: Calendar },
    { key: 'earnings',     label: 'Earnings',     icon: Wallet   },
    { key: 'reports',      label: 'Reports',      icon: FileText },
    { key: 'availability', label: 'Availability', icon: CalendarPlus },
    { key: 'profile',      label: 'Profile',      icon: User },
    { key: 'emergencies',  label: 'Emergencies',  icon: Bell },
  ];

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  useEffect(() => {
    api.get('/tracking/clients').then(({ data }) => {
      setClients(data);
      if (data.length) setSelectedClientId(data[0].id);
    }).catch(() => setClients([]));
  }, []);

  useEffect(() => {
    if (!selectedClientId) return;
    api.get(`/tracking/report/${selectedClientId}`).then(({ data }) => {
      setClientReport(data);
      setRoutineItems((data.routine?.items || []).map((item, index) => ({ id: index + 1, time: item.time,
        activity: item.activity, details: item.details || '', category: item.category || 'general' })));
    }).catch(() => setClientReport(null));
  }, [selectedClientId]);

  useEffect(() => {
    const loadEmergencies = () => {
      api.get('/emergency/').then(({ data }) => setEmergencies(data)).catch(() => setEmergencies([]));
    };
    loadEmergencies();
    const timer = window.setInterval(loadEmergencies, 2000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    api.get('/consultations/expert').then(({ data }) => setAppointments(data)).catch(() => setAppointments([]));
  }, []);

  useEffect(() => {
    api.get('/experts/travel-mode')
      .then(({ data }) => {
        setTravelMode(Boolean(data.enabled));
        updateUser({ travelMode: Boolean(data.enabled) });
      })
      .catch(() => {
        setTravelMode(Boolean(user?.travelMode));
      });
  }, []);

  // Fetch expert profile to get expert ID
  useEffect(() => {
    api.get('/experts/me').then(({ data }) => {
      if (data?.id) {
        // Fetch availability slots for this expert
        api.get('/availability/my-availability').then(({ data }) => setAvailabilitySlots(data)).catch(() => setAvailabilitySlots([]));
        api.get('/availability/my-slots').then(({ data }) => setMySlots(data)).catch(() => setMySlots([]));
      }
    }).catch(() => {});
  }, []);

  const toggleTravel = async () => {
    const next = !travelMode;
    if (!next) {
      try {
        await api.patch('/experts/travel-mode', null, { params: { enabled: false } });
        setTravelMode(false);
        updateUser({ travelMode: false });
        toast.success('Travel mode disabled');
      } catch (error) { toast.error(error.response?.data?.detail || 'Could not disable travel mode'); }
      return;
    }

    const activateAt = async (lat, lng) => {
      try {
        await api.patch('/experts/travel-mode', null, { params: { enabled: true, lat, lng, radius_km: 25 } });
        setTravelMode(true);
        updateUser({ travelMode: true });
        toast.success('Travel mode activated');
      } catch (error) { toast.error(error.response?.data?.detail || 'Could not update travel mode'); }
    };

    if (navigator.geolocation && (window.isSecureContext || window.location.hostname === 'localhost')) {
      navigator.geolocation.getCurrentPosition(
        (position) => activateAt(position.coords.latitude, position.coords.longitude),
        () => toast.error('Location denied or unavailable. Set coordinates in Profile or enable browser location.'),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
      );
    } else {
      await activateAt(Number(profileForm.lat), Number(profileForm.lng));
    }
  };

  const saveProfile = async () => {
    try {
      await api.patch('/experts/profile', {
        name: profileForm.name,
        specialty: profileForm.specialty,
        bio: profileForm.bio,
        experience_years: Number(profileForm.experienceYears),
        fee: Number(profileForm.fee),
        phone: profileForm.phone,
        languages: profileForm.languages.split(',').map((v) => v.trim()).filter(Boolean),
      });
      updateUser({ name: profileForm.name, phone: profileForm.phone });
      toast.success('Expert profile updated');
    } catch (error) { toast.error(error.response?.data?.detail || 'Could not update profile'); }
  };

  const saveClientRoutine = async () => {
    if (!clientReport?.subscriptionActive) {
      toast.error('Cannot edit routine: Client subscription has ended');
      return;
    }
    try {
      await api.put('/onboarding/routine', { user_id: selectedClientId, goal: clientReport?.routine?.goal || 'general_fitness', items: routineItems });
      toast.success('Client routine updated');
    } catch (error) { toast.error(error.response?.data?.detail || 'Could not update client routine'); }
  };

  const updateEmergency = async (id, status) => {
    try {
      await api.patch(`/emergency/${id}/status`, { status });
      setEmergencies((rows) => rows.map((row) => row.id === id ? { ...row, status } : row));
      toast.success(`Emergency marked ${status}`);
    } catch (error) { toast.error(error.response?.data?.detail || 'Could not update emergency'); }
  };

  const loadClientReport = async (clientId) => {
    setSelectedClientId(clientId);
    if (!clientId) return setClientReport(null);

    try {
      const { data } = await api.get(`/tracking/report/${clientId}`);
      setClientReport(data);
      setRoutineItems((data.routine?.items || []).map((item, index) => ({ id: index + 1, time: item.time,
        activity: item.activity, details: item.details || '', category: item.category || 'general' })));
    } catch (error) {
      setClientReport(null);
      toast.error('Could not load client report');
    }
  };

  const addAvailabilitySlot = async () => {
    try {
      await api.post('/availability/expert', newAvailability);
      toast.success('Availability slot added');
      setNewAvailability({ day_of_week: 0, start_time: '09:00', end_time: '17:00' });
      const { data } = await api.get('/availability/my-availability');
      setAvailabilitySlots(data);
    } catch (error) { toast.error(error.response?.data?.detail || 'Could not add slot'); }
  };

  const deleteAvailabilitySlot = async (slotId) => {
    try {
      await api.delete(`/availability/expert/${slotId}`);
      toast.success('Slot deleted');
      setAvailabilitySlots(s => s.filter(s => s.id !== slotId));
    } catch (error) { toast.error(error.response?.data?.detail || 'Could not delete slot'); }
  };

  const generateSlots = async () => {
    try {
      setShowGenerateSlots(true);
      await api.post('/availability/slots/generate', null, { params: { days_ahead: 30 } });
      toast.success('Time slots generated for 30 days');
      const { data } = await api.get('/availability/my-slots');
      setMySlots(data);
    } catch (error) { toast.error(error.response?.data?.detail || 'Could not generate slots'); }
    finally { setShowGenerateSlots(false); }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="md:pl-64 pb-24 md:pb-8">
        <header className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/80 border-b border-white/[0.06] px-5 md:px-8 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold">Expert Dashboard</h1>
              <p className="text-sm text-gray-400">Dr. {user?.name?.split(' ').slice(1).join(' ') || user?.name}</p>
            </div>

            {/* Travel mode toggle */}
            <div className="flex items-center gap-3 glass px-4 py-2.5 rounded-xl">
              <div>
                <p className="text-xs font-semibold text-sm">✈️ Travel Mode</p>
                <p className="text-[10px] text-gray-500">Appear in emergency searches</p>
              </div>
              <button
                onClick={toggleTravel}
                className={`w-11 h-6 rounded-full transition-all duration-200 relative flex-shrink-0 ${travelMode ? 'bg-green-500' : 'bg-white/10'}`}
              >
                <span
                  className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200"
                  style={{ left: travelMode ? '22px' : '2px' }}
                />
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-5 md:px-8 py-6 space-y-6">
          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Today's Patients",  value: `${appointments.filter((a) => ['paid', 'active'].includes(a.status)).length} apt`, icon: Users,         color: 'text-primary-400' },
              { label: 'Rating',             value: '4.9 ⭐',    icon: Star,          color: 'text-yellow-400' },
              { label: 'Total Consults',     value: '342',       icon: Stethoscope,   color: 'text-accent-400' },
              { label: 'This Month',         value: formatCurrency(MOCK_EARNINGS.month), icon: TrendingUp, color: 'text-green-400' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="stat-card">
                <Icon size={18} className={`${color} mb-1`} />
                <p className={`text-xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            ))}
          </div>

          {/* Travel mode banner */}
          {travelMode && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass border border-green-500/25 p-4 rounded-xl flex items-center gap-3"
            >
              <span className="text-2xl">✈️</span>
              <div>
                <p className="font-semibold text-green-400 text-sm">Travel Mode is Active</p>
                <p className="text-xs text-gray-400">You are now visible to patients seeking emergency help near your location.</p>
              </div>
              <button onClick={toggleTravel} className="ml-auto text-xs text-gray-500 hover:text-gray-300 transition-colors">Turn Off</button>
            </motion.div>
          )}

          {/* Tabs */}
          <div className="flex gap-2 flex-wrap">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`tab-btn ${activeTab === key ? 'tab-btn-active' : 'tab-btn-inactive'}`}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          {/* ── APPOINTMENTS ── */}
          {activeTab === 'appointments' && (
            <div className="space-y-3">
              <h2 className="font-semibold text-gray-300 text-sm">Upcoming Appointments</h2>
              {appointments.length === 0 ? (
                <div className="card text-sm text-gray-500">No subscribed consultations yet.</div>
              ) : appointments.map((apt) => (
                <motion.div
                  key={apt.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex gap-4 flex-1 min-w-0">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500/30 to-accent-500/30 border border-primary-500/20 flex items-center justify-center font-bold text-primary-300 flex-shrink-0">
                        {apt.clientName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{apt.clientName}</p>
                        <p className="text-xs text-gray-400">Subscription · {apt.status}</p>
                        <div className="flex items-center gap-3 mt-1">
                          {apt.startedAt && <span className="flex items-center gap-1 text-xs text-gray-500"><Clock size={10} /> {formatRelative(apt.startedAt)}</span>}
                          <span className="text-xs text-primary-400">{formatCurrency(apt.amount)}</span>
                        </div>
                        {apt.notes && <p className="text-xs text-gray-500 mt-1 italic">"{apt.notes}"</p>}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      <span className="badge bg-primary-500/10 text-primary-300 border border-primary-500/20">
                        {apt.mode === 'video' ? '📹 Video' : apt.mode === 'voice' ? '📞 Voice' : '💬 Chat'}
                      </span>
                      <Button size="xs" icon={Video} onClick={() => navigate(`/consult/${apt.id}/chat`)}>
                        Chat
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* ── EARNINGS ── */}
          {activeTab === 'earnings' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: "Today",   value: MOCK_EARNINGS.today,   color: 'text-primary-400' },
                  { label: "This Week", value: MOCK_EARNINGS.week,  color: 'text-accent-400' },
                  { label: "This Month", value: MOCK_EARNINGS.month, color: 'text-green-400' },
                  { label: "Pending Payout", value: MOCK_EARNINGS.pending, color: 'text-yellow-400' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="stat-card text-center">
                    <p className={`text-xl font-bold ${color}`}>{formatCurrency(value)}</p>
                    <p className="text-xs text-gray-500 mt-1">{label}</p>
                  </div>
                ))}
              </div>
              <div className="card">
                <h3 className="font-semibold mb-4 text-sm text-gray-300">Recent Payouts</h3>
                <div className="space-y-2">
                  {[
                    { date: '01 Nov 2024', amount: 12000, status: 'paid' },
                    { date: '01 Oct 2024', amount: 29500, status: 'paid' },
                    { date: '01 Sep 2024', amount: 18000, status: 'paid' },
                  ].map((p, i) => (
                    <div key={i} className="flex items-center justify-between p-3 glass-strong rounded-xl">
                      <span className="text-sm text-gray-400">{p.date}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-sm">{formatCurrency(p.amount)}</span>
                        <span className="badge bg-green-500/15 text-green-300 border border-green-500/20">✓ Paid</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── REPORTS ── */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              <h2 className="font-semibold text-gray-300 text-sm">Patient Report & Routine</h2>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {clients.map((client) => (
                  <button key={client.id} onClick={() => setSelectedClientId(client.id)} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm ${selectedClientId === client.id ? 'bg-primary-500 text-white' : 'glass text-gray-300'}`}>
                    {client.name}
                  </button>
                ))}
              </div>
              {clientReport ? (
                <>
                  <div className="card flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">{clientReport.client.name}</p>
                      <p className="text-xs text-gray-500">Goal: {clientReport.client.goal || 'Not set'} · {clientReport.client.age ? `${clientReport.client.age} yrs` : 'Age not set'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="badge bg-green-500/10 text-green-300 border border-green-500/15">
                        {clientReport.goalCompletionPercent}% goals
                      </span>
                      {clientReport.subscriptionActive ? (
                        <span className="badge bg-green-500/10 text-green-300 border border-green-500/15">
                          <Shield size={10} className="inline" /> Active
                        </span>
                      ) : (
                        <span className="badge bg-red-500/10 text-red-300 border border-red-500/15">
                          <AlertCircle size={10} className="inline" /> Ended
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid md:grid-cols-3 gap-3">
                    <div className="stat-card"><p className="text-xl font-bold text-primary-400">{clientReport.goalCompletionPercent}%</p><p className="text-xs text-gray-500">Goal completion</p></div>
                    <div className="stat-card"><p className="text-xl font-bold text-green-400">{clientReport.permanentMemory?.streak || 0} days</p><p className="text-xs text-gray-500">Current streak</p></div>
                    <div className="stat-card"><p className="text-xl font-bold text-accent-400">{clientReport.client.weight || '—'} kg</p><p className="text-xs text-gray-500">Weight</p></div>
                  </div>
                  {clientReport.dailyMemory && (
                    <div className="card space-y-3">
                      <button
                        onClick={() => setExpandedSections(s => ({ ...s, dailyReport: !s.dailyReport }))}
                        className="flex items-center justify-between w-full px-4 py-3 text-left"
                      >
                        <h3 className="font-semibold text-sm text-gray-300 flex items-center gap-2">Daily Report</h3>
                        <ChevronDown
                          size={16}
                          className={`text-gray-500 transition-transform ${expandedSections.dailyReport ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {expandedSections.dailyReport && (
                        <div className="px-4 pb-4 space-y-3 animate-enter">
                          <p className="text-sm text-gray-400">{clientReport.dailyMemory.summary}</p>
                          <div className="grid md:grid-cols-2 gap-3">
                            <div><p className="text-xs text-gray-500 mb-2">Health tips</p>{clientReport.dailyMemory.healthTips.map((tip, i) => <p key={i} className="text-sm text-gray-300 mb-1">• {tip}</p>)}</div>
                            <div><p className="text-xs text-gray-500 mb-2">Medicine reminders</p>{clientReport.dailyMemory.medicineReminders.map((med, i) => <p key={i} className="text-sm text-gray-300 mb-1">• {med.name} — {med.dosage}</p>)}</div>
                            <div><p className="text-xs text-gray-500 mb-2">Diet suggestions</p>{clientReport.dailyMemory.dietSuggestions.map((meal, i) => <p key={i} className="text-sm text-gray-300 mb-1">• {meal.name}</p>)}</div>
                            <div><p className="text-xs text-gray-500 mb-2">Weekly insights</p>{clientReport.permanentMemory?.insights.map((insight, i) => <p key={i} className="text-sm text-gray-300 mb-1">• {insight}</p>)}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="card space-y-3">
                    <button
                      onClick={() => setExpandedSections(s => ({ ...s, routineEditor: !s.routineEditor }))}
                      className="flex items-center justify-between w-full px-4 py-3 text-left"
                    >
                      <h3 className="font-semibold text-sm text-gray-300 flex items-center gap-2">
                        Routine Editor
                        {!clientReport.subscriptionActive && (
                          <span className="badge bg-red-500/10 text-red-300 border border-red-500/15 text-xs">
                            <AlertCircle size={10} className="inline" /> Subscription Ended - Read Only
                          </span>
                        )}
                      </h3>
                      <ChevronDown
                        size={16}
                        className={`text-gray-500 transition-transform ${expandedSections.routineEditor ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {expandedSections.routineEditor && (
                      <div className="px-4 pb-4 animate-enter">
                        {routineItems.map((item, index) => (
                          <div key={item.id} className="grid md:grid-cols-[100px_1fr_1fr_auto] gap-2 opacity-100">
                            <input 
                              className="input-field" 
                              value={item.time} 
                              onChange={(e) => setRoutineItems((rows) => rows.map((r, i) => i === index ? { ...r, time: e.target.value } : r))} 
                              disabled={!clientReport.subscriptionActive}
                            />
                            <input 
                              className="input-field" 
                              value={item.activity} 
                              onChange={(e) => setRoutineItems((rows) => rows.map((r, i) => i === index ? { ...r, activity: e.target.value } : r))} 
                              disabled={!clientReport.subscriptionActive}
                            />
                            <input 
                              className="input-field" 
                              value={item.details} 
                              onChange={(e) => setRoutineItems((rows) => rows.map((r, i) => i === index ? { ...r, details: e.target.value } : r))} 
                              disabled={!clientReport.subscriptionActive}
                            />
                            <select 
                              value={item.category} 
                              onChange={(e) => setRoutineItems((rows) => rows.map((r, i) => i === index ? { ...r, category: e.target.value } : r))} 
                              className="input-field select-field"
                              disabled={!clientReport.subscriptionActive}
                            >
                              <option value="general">General</option>
                              <option value="diet">Diet</option>
                              <option value="exercise">Exercise</option>
                              <option value="medication">Medication</option>
                            </select>
                            {clientReport.subscriptionActive && (
                              <button onClick={() => setRoutineItems((rows) => rows.filter((_, i) => i !== index))} className="btn-danger" disabled={!clientReport.subscriptionActive}>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            )}
                          </div>
                        ))}
                        {clientReport.subscriptionActive && (
                          <>
                            <Button onClick={() => setRoutineItems((items) => [...items, { id: Date.now(), time: '09:00', activity: '', details: '', category: 'general' }])} icon={PlusCircle} className="w-full justify-center">
                              Add Routine Item
                            </Button>
                            <Button onClick={saveClientRoutine} icon={Save} className="w-full justify-center">
                              Save Routine
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="card text-sm text-gray-500">Select a client to view their report and routine.</div>
              )}
            </div>
          )}

          {/* ── AVAILABILITY ── */}
          {activeTab === 'availability' && (
            <div className="space-y-6">
              {/* Recurring Availability */}
              <div className="card space-y-4">
                <h3 className="font-semibold text-gray-300 flex items-center gap-2">
                  <CalendarPlus size={18} /> Weekly Recurring Availability
                </h3>
                <p className="text-sm text-gray-500">Set your recurring weekly schedule. Generate time slots for booking.</p>
                
                <div className="grid md:grid-cols-4 gap-3">
                  <select value={newAvailability.day_of_week} onChange={(e) => setNewAvailability({...newAvailability, day_of_week: Number(e.target.value)})} className="input-field select-field">
                    {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                  </select>
                  <input type="time" value={newAvailability.start_time} onChange={(e) => setNewAvailability({...newAvailability, start_time: e.target.value})} className="input-field" />
                  <input type="time" value={newAvailability.end_time} onChange={(e) => setNewAvailability({...newAvailability, end_time: e.target.value})} className="input-field" />
                  <Button onClick={addAvailabilitySlot} icon={PlusCircle} className="justify-center">Add Slot</Button>
                </div>

                <div className="space-y-2">
                  {availabilitySlots.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">No recurring slots set yet.</p>
                  ) : availabilitySlots.map((slot) => (
                    <div key={slot.id} className="flex items-center justify-between p-3 glass rounded-xl">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium w-24">{DAYS[slot.day_of_week]}</span>
                        <span className="text-sm text-gray-400">{slot.start_time} - {slot.end_time}</span>
                      </div>
                      <Button variant="danger" size="xs" icon={CalendarX} onClick={() => deleteAvailabilitySlot(slot.id)}>Remove</Button>
                    </div>
                  ))}
                </div>

                <Button onClick={generateSlots} icon={CalendarPlus} disabled={showGenerateSlots} className="w-full justify-center">
                  {showGenerateSlots ? 'Generating…' : 'Generate Time Slots for 30 Days'}
                </Button>
              </div>

              {/* Generated Slots Preview */}
              <div className="card">
                <h3 className="font-semibold text-gray-300 mb-4">Upcoming Bookable Slots</h3>
                <p className="text-sm text-gray-500 mb-4">These are the generated time slots patients can book.</p>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {availabilitySlots.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">No recurring slots set yet. Add a recurring slot and click Generate Time Slots.</p>
                  ) : (
                    <>
                      <div className="mb-3">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => api.get('/availability/my-slots').then(({ data }) => setAvailabilitySlots(data))}
                        >
                          Refresh Slots
                        </Button>
                      </div>
                      {mySlots.length === 0 ? (
                        <p className="text-sm text-gray-500 text-center py-4">No time slots generated yet. Click "Generate Time Slots" above.</p>
                      ) : mySlots.map((slot) => (
                        <div key={slot.id} className="flex items-center justify-between p-3 glass rounded-xl">
                          <div>
                            <p className="font-medium">{new Date(slot.start_at).toLocaleString()}</p>
                            <p className="text-xs text-gray-500">to {new Date(slot.end_at).toLocaleTimeString()}</p>
                          </div>
                          <span className={`badge ${slot.is_booked ? 'bg-green-500/15 text-green-300 border-green-500/20' : 'bg-primary-500/15 text-primary-300 border-primary-500/20'}`}>
                            {slot.is_booked ? 'Booked' : 'Available'}
                          </span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── PROFILE ── */}
          {activeTab === 'profile' && (
            <div className="card space-y-4">
              <h2 className="font-semibold text-gray-300">Professional Profile</h2>
              <div className="grid md:grid-cols-2 gap-3">
                <input className="input-field" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} placeholder="Full name" />
                <input className="input-field" value={profileForm.specialty} onChange={(e) => setProfileForm({ ...profileForm, specialty: e.target.value })} placeholder="Specialty" />
                <input className="input-field" type="number" value={profileForm.experienceYears} onChange={(e) => setProfileForm({ ...profileForm, experienceYears: e.target.value })} placeholder="Experience years" />
                <input className="input-field" type="number" value={profileForm.fee} onChange={(e) => setProfileForm({ ...profileForm, fee: e.target.value })} placeholder="Consultation fee" />
                <input className="input-field" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Phone number" />
                <input className="input-field" value={profileForm.languages} onChange={(e) => setProfileForm({ ...profileForm, languages: e.target.value })} placeholder="Languages (comma separated)" />
                <input className="input-field" type="number" step="0.000001" value={profileForm.lat} onChange={(e) => setProfileForm({ ...profileForm, lat: e.target.value })} placeholder="Latitude" />
                <input className="input-field" type="number" step="0.000001" value={profileForm.lng} onChange={(e) => setProfileForm({ ...profileForm, lng: e.target.value })} placeholder="Longitude" />
              </div>
              <textarea className="input-field min-h-28" value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} placeholder="Professional bio" />
              <Button onClick={saveProfile} icon={Save}>Save Profile</Button>
            </div>
          )}

          {/* ── EMERGENCIES ── */}
          {activeTab === 'emergencies' && (
            <div className="space-y-4">
              <h2 className="font-semibold text-gray-300 text-sm">Emergency Requests</h2>
              {emergencies.length === 0 ? (
                <div className="card text-sm text-gray-500">No emergency requests at the moment.</div>
              ) : (
                emergencies.map((emergency) => (
                  <motion.div
                    key={emergency.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="card"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex gap-4 flex-1 min-w-0">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500/30 to-accent-500/30 border border-red-500/20 flex items-center justify-center font-bold text-red-300 flex-shrink-0">
                          {(emergency.patient || 'P').charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{emergency.patient}</p>
                          <p className="text-xs text-gray-400">{emergency.age} yrs · {emergency.condition}</p>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="flex items-center gap-1 text-xs text-gray-500"><Clock size={10} /> {formatRelative(emergency.createdAt)}</span>
                            <span className="text-xs text-red-400 font-semibold">{emergency.status}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        {emergency.status === 'pending' ? (
                          <>
                            <Button size="xs" icon={CheckCircle2} onClick={() => updateEmergency(emergency.id, 'accepted')}>Accept</Button>
                            <Button size="xs" variant="danger" icon={CheckCircle2} onClick={() => updateEmergency(emergency.id, 'cancelled')}>Cancel</Button>
                          </>
                        ) : emergency.status === 'accepted' ? (
                          <Button size="xs" onClick={() => setRoomRequestId(emergency.id)}>Open Response Room</Button>
                        ) : null}
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          )}
        </main>

        {roomRequestId && (
            <EmergencyRoom requestId={roomRequestId} onClose={() => setRoomRequestId(null)} />
          )}
      </div>
    </div>
  );
}

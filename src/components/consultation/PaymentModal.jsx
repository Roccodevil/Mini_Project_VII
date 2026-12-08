import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Video, Phone, CheckCircle2, Shield, Lock, CreditCard, Smartphone, Calendar, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { formatCurrency } from '../../utils/formatters';
import { RAZORPAY_KEY_ID } from '../../utils/constants';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const TAX_RATE = 0.18;

export default function PaymentModal({ isOpen, expert, type, onClose }) {
  const navigate = useNavigate();
  const [step, setStep] = useState('slots'); // 'slots' | 'summary' | 'method' | 'processing' | 'success'
  const [method, setMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [consultationId, setConsultationId] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slots, setSlots] = useState([]);
  const [currentWeek, setCurrentWeek] = useState(() => {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay() + 1); // Monday
    return start;
  });
  const [loadingSlots, setLoadingSlots] = useState(false);

  const TAX_RATE = 0.18;

  const fetchSlots = async () => {
    if (!expert) return;
    setLoadingSlots(true);
    try {
      const from = currentWeek.toISOString().split('T')[0];
      const to = new Date(currentWeek);
      to.setDate(to.getDate() + 6);
      const toStr = to.toISOString().split('T')[0];
      const { data } = await api.get(`/availability/slots/${expert.id}`, {
        params: { from_date: from + 'T00:00:00', to_date: toStr + 'T23:59:59' },
      });
      setSlots(data);
    } catch (_error) {
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (step === 'slots') {
      fetchSlots();
    }
  }, [currentWeek, step]);

  const formatSlotTime = (iso) => {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatSlotDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const handleSlotSelect = (slot) => {
    setSelectedSlot(slot);
  };

  const handlePay = async () => {
    if (!selectedSlot) {
      toast.error('Please select a time slot');
      return;
    }
    setStep('processing');
    try {
      // Demo mode: skip Razorpay, simulate instant payment
      if (demoMode) {
        // Simulate payment processing
        await new Promise((r) => setTimeout(r, 1200));

        // Create consultation directly (bypasses Razorpay and slot booking)
        const { data: orderData } = await api.post('/consultations/create', null, {
          params: { expert_id: expert.id, mode: type, duration_minutes: 30 },
        });

        setConsultationId(orderData.consultationId);
        setStep('success');
        toast.success('Demo consultation booked! 🎉');
        return;
      }

      // Book the slot first (creates PENDING consultation)
      const { data: slotData } = await api.post('/availability/slots/book', null, {
        params: { slot_id: selectedSlot.id, mode: type, duration_minutes: 30 },
      });
      setConsultationId(slotData.consultationId);

      // Create Razorpay order via backend
      const { data: orderData } = await api.post('/consultations/create', null, {
        params: { expert_id: expert.id, mode: type, duration_minutes: 30 },
      });

      // If already subscribed, skip payment
      if (orderData.alreadySubscribed) {
        setStep('success');
        toast.success('Consultation already active!');
        return;
      }

      const options = {
        key: RAZORPAY_KEY_ID,
        amount: Math.round(orderData.amount * 100),
        currency: 'INR',
        name: 'HealthAI',
        description: `${type === 'video' ? 'Video' : 'Voice'} consultation with ${expert.name}`,
        order_id: orderData.order.id,
        handler: async (response) => {
          try {
            await api.post('/consultations/payment/verify', null, {
              params: {
                order_id: response.razorpay_order_id,
                payment_id: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                consultation_id: slotData.consultationId,
              },
            });
            setStep('success');
            toast.success('Consultation booked! 🎉');
          } catch (_verifyError) {
            toast.error('Payment verification failed');
            setStep('method');
          }
        },
        modal: { ondismiss: () => setStep('method') },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      setStep('method');
      toast.error(error.response?.data?.detail || 'Could not create payment order');
    }
  };

  if (!expert) return null;

  const fee = expert.fee;
  const tax = Math.round(fee * TAX_RATE);
  const total = fee + tax;
  const currency = 'INR';

  const handleClose = () => {
    setStep('slots');
    setMethod('upi');
    setUpiId('');
    setConsultationId(null);
    setSelectedSlot(null);
    onClose();
  };

  const prevWeek = () => setCurrentWeek(w => { const d = new Date(w); d.setDate(d.getDate() - 7); return d; });
  const nextWeek = () => setCurrentWeek(w => { const d = new Date(w); d.setDate(d.getDate() + 7); return d; });

  // Group slots by day
  const slotsByDay = slots.reduce((acc, slot) => {
    const dateKey = new Date(slot.start_at).toDateString();
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(slot);
    return acc;
  }, {});

  const sortedDays = Object.keys(slotsByDay).sort((a, b) => new Date(a) - new Date(b));

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="" size="lg" showClose={step !== 'processing'}>
      {step === 'slots' && (
        <div className="space-y-5">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 border border-primary-500/30 mb-3">
              {type === 'video' ? <Video size={22} className="text-primary-400" /> : <Phone size={22} className="text-accent-400" />}
            </div>
            <h3 className="font-bold text-lg">{type === 'video' ? 'Video' : 'Voice'} Consultation</h3>
            <p className="text-gray-400 text-sm mt-1">with {expert.name}</p>
          </div>

          {/* Week navigation */}
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" icon={ChevronLeft} onClick={prevWeek} />
            <h4 className="font-semibold">
              {currentWeek.toLocaleDateString([], { month: 'short', day: 'numeric' })} -{' '}
              {new Date(currentWeek.getTime() + 6*86400000).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
            </h4>
            <Button variant="ghost" size="sm" icon={ChevronRight} onClick={nextWeek} />
          </div>

          {/* Slots */}
          {loadingSlots ? (
            <div className="text-center py-8">
              <div className="w-6 h-6 rounded-full border-2 border-primary-500/40 border-t-primary-400 animate-spin mx-auto" />
              <p className="text-sm text-gray-400 mt-2">Loading available slots…</p>
            </div>
          ) : sortedDays.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Calendar size={32} className="mx-auto mb-2 opacity-50" />
              <p>No available slots this week. Try next week.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {sortedDays.map((dayKey) => {
                const daySlots = slotsByDay[dayKey];
                const availableSlots = daySlots.filter(s => !s.is_booked);
                if (availableSlots.length === 0) return null;
                return (
                  <div key={dayKey} className="space-y-2">
                    <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                      {formatSlotDate(availableSlots[0].start_at)}
                    </h5>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {availableSlots.map((slot) => (
                        <button
                          key={slot.id}
                          onClick={() => handleSlotSelect(slot)}
                          className={`p-3 rounded-xl text-center transition-all ${
                            selectedSlot?.id === slot.id
                              ? 'ring-2 ring-primary-500 bg-primary-500/10'
                              : 'glass glass-hover'
                          }`}
                        >
                          <p className="text-sm font-semibold">{formatSlotTime(slot.start_at)} - {formatSlotTime(slot.end_at)}</p>
                          <p className="text-xs text-gray-500">{Math.round((new Date(slot.end_at) - new Date(slot.start_at)) / 60000)} min</p>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex gap-3 pt-4 border-t border-white/[0.06]">
            <Button variant="secondary" onClick={() => setStep('summary')} disabled={!selectedSlot} className="flex-1">
              Continue to Payment
            </Button>
          </div>
        </div>
      )}

      {step === 'summary' && (
        <div className="space-y-5">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 border border-primary-500/30 mb-3">
              {type === 'video' ? <Video size={22} className="text-primary-400" /> : <Phone size={22} className="text-accent-400" />}
            </div>
            <h3 className="font-bold text-lg">{type === 'video' ? 'Video' : 'Voice'} Consultation</h3>
            <p className="text-gray-400 text-sm mt-1">with {expert.name}</p>
            {selectedSlot && (
              <div className="mt-3 p-3 glass rounded-xl text-sm">
                <p className="flex items-center gap-2 text-gray-300">
                  <Calendar size={14} className="text-primary-400" />
                  <span>{formatSlotDate(selectedSlot.start_at)}</span>
                </p>
                <p className="flex items-center gap-2 text-gray-300 mt-1">
                  <Clock size={14} className="text-accent-400" />
                  <span>{formatSlotTime(selectedSlot.start_at)} - {formatSlotTime(selectedSlot.end_at)}</span>
                </p>
              </div>
            )}
          </div>

          {/* Bill summary */}
          <div className="glass-strong p-4 rounded-xl space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Consultation fee</span>
              <span>{formatCurrency(fee, currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">GST (18%)</span>
              <span>{formatCurrency(tax, currency)}</span>
            </div>
            <div className="border-t border-white/[0.08] pt-2 mt-2 flex justify-between font-bold text-base">
              <span>Total</span>
              <span className="text-primary-400">{formatCurrency(total, currency)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Shield size={12} className="text-green-400" />
            Payments are secure and encrypted via Razorpay
          </div>

          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setStep('slots')} className="flex-1">Back</Button>
            <Button onClick={() => setStep('method')} className="flex-1">Proceed to Payment</Button>
          </div>
        </div>
      )}

      {step === 'method' && (
        <div className="space-y-5">
          <h3 className="font-bold text-lg">Choose Payment Method</h3>

          {/* Method options */}
          <div className="space-y-2">
            {[
              { key: 'upi', label: 'UPI', icon: Smartphone, desc: 'Google Pay, PhonePe, Paytm' },
              { key: 'card', label: 'Debit/Credit Card', icon: CreditCard, desc: 'Visa, Mastercard, Rupay' },
              { key: 'netbanking', label: 'Net Banking', icon: Lock, desc: 'All major banks' },
            ].map(({ key, label, icon: Icon, desc }) => (
              <button
                key={key}
                onClick={() => setMethod(key)}
                className={`w-full flex items-center gap-3 p-4 rounded-xl transition-all text-left ${method === key ? 'ring-2 ring-primary-500 bg-primary-500/10' : 'glass glass-hover'}`}
              >
                <Icon size={20} className="text-primary-400 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-sm">{label}</p>
                  <p className="text-xs text-gray-500">{desc}</p>
                </div>
              </button>
            ))}
          </div>

          {method === 'upi' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">UPI ID</label>
              <input
                type="text"
                className="input-field"
                placeholder="yourname@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
            </div>
          )}

          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setStep('summary')}>Back</Button>
            <Button onClick={handlePay} className="flex-1">
              Pay {formatCurrency(total, currency)}
            </Button>
          </div>

          {/* Demo mode toggle */}
          <div className="flex items-center gap-2 p-3 glass rounded-xl border border-yellow-500/20 bg-yellow-500/5">
            <input
              type="checkbox"
              checked={demoMode}
              onChange={(e) => setDemoMode(e.target.checked)}
              className="rounded text-primary-400 focus:ring-primary-500"
            />
            <label className="text-sm text-gray-300 cursor-pointer">
              Demo Mode (skip Razorpay, instant booking)
            </label>
          </div>
        </div>
      )}

      {step === 'processing' && (
        <div className="text-center py-8 space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 rounded-full border-2 border-primary-500/30 animate-spin-slow" />
            <div className="absolute inset-2 rounded-full border-2 border-t-accent-400 border-transparent animate-spin" />
            <div className="absolute inset-4 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 animate-pulse" />
          </div>
          <p className="font-semibold">Processing payment…</p>
          <p className="text-sm text-gray-400">Please do not close this window</p>
        </div>
      )}

      {step === 'success' && (
        <div className="text-center py-6 space-y-4">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="w-16 h-16 mx-auto rounded-full bg-green-500/20 border-2 border-green-500/40 flex items-center justify-center"
          >
            <CheckCircle2 size={32} className="text-green-400" />
          </motion.div>
          <div>
            <h3 className="font-bold text-lg text-green-400">Booking Confirmed!</h3>
            <p className="text-sm text-gray-400 mt-1">Your consultation with {expert.name} is booked.</p>
          </div>
          <div className="glass-strong p-4 rounded-xl text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">Amount paid</span>
              <span className="font-semibold text-primary-400">{formatCurrency(total, currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Transaction ID</span>
              <span className="font-mono text-xs text-gray-400">TXN{Date.now().toString().slice(-8)}</span>
            </div>
            {selectedSlot && (
              <div className="flex justify-between">
                <span className="text-gray-500">Time</span>
                <span className="font-semibold text-gray-300">
                  {formatSlotDate(selectedSlot.start_at)} {formatSlotTime(selectedSlot.start_at)} - {formatSlotTime(selectedSlot.end_at)}
                </span>
              </div>
            )}
          </div>
          <p className="text-xs text-gray-500">A confirmation has been sent to your email & phone.</p>
          <div className="flex gap-3">
            {consultationId && (
              <Button onClick={() => { handleClose(); navigate(`/consult/${consultationId}/chat`); }} variant="secondary" className="flex-1">
                Open Chat
              </Button>
            )}
            <Button onClick={handleClose} className="flex-1">Done</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

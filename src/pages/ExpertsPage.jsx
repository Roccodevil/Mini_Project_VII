import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Search, Star, MapPin, Clock, Video,
  Phone, ChevronRight, Award, Languages, GraduationCap, Tag, MessageSquare
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import PaymentModal from '../components/consultation/PaymentModal';
import { formatCurrency } from '../utils/formatters';
import api from '../api/axios';

const SPECIALTIES = [
  'All', 'General Physician', 'Cardiologist', 'Dermatologist',
  'Orthopedist', 'Neurologist', 'Psychiatrist', 'Nutritionist',
];

function ExpertAvatar({ expert, size = 'md' }) {
  const s = size === 'lg' ? 'w-20 h-20 text-2xl' : size === 'sm' ? 'w-10 h-10 text-sm' : 'w-14 h-14 text-lg';
  return (
    <div className={`${s} rounded-full bg-gradient-to-br from-primary-500/40 to-accent-500/40 border-2 border-primary-500/30 flex items-center justify-center font-bold flex-shrink-0`}>
      {expert.name.charAt(0)}
    </div>
  );
}

function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-1">
      <Star size={12} className="text-yellow-400 fill-yellow-400" />
      <span className="text-sm font-semibold text-yellow-300">{rating}</span>
    </div>
  );
}

function ExpertProfileModal({ expert, onClose, onBook }) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex gap-4 items-start">
        <ExpertAvatar expert={expert} size="lg" />
        <div className="flex-1 min-w-0">
          <h3 className="text-xl font-bold">{expert.name}</h3>
          <p className="text-primary-400 text-sm font-medium">{expert.specialty}</p>
          <p className="text-gray-400 text-sm">{expert.experience} years experience</p>
          <div className="flex items-center gap-3 mt-2">
            <StarRating rating={expert.rating} />
            <span className="text-xs text-gray-500">({expert.reviews} reviews)</span>
            {expert.travelMode && (
              <span className="badge bg-green-500/15 text-green-300 border border-green-500/25">✈️ Traveling</span>
            )}
          </div>
        </div>
      </div>

      {/* Bio */}
      {expert.bio && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-2">About</h4>
          <p className="text-sm text-gray-400 leading-relaxed">{expert.bio}</p>
        </div>
      )}

      {/* Certifications */}
      {expert.education && expert.education.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
            <GraduationCap size={14} /> Certifications
          </h4>
          <div className="space-y-1">
            {expert.education.map((e, i) => (
              <p key={i} className="text-sm text-gray-400 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-400 flex-shrink-0" />
                {e}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Specializations */}
      {expert.tags && expert.tags.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
            <Tag size={14} /> Specializations
          </h4>
          <div className="flex flex-wrap gap-2">
            {expert.tags.map((tag) => (
              <span key={tag} className="badge bg-primary-500/10 text-primary-300 border border-primary-500/20">{tag}</span>
            ))}
          </div>
        </div>
      )}

      {/* Languages */}
      {expert.languages && expert.languages.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
            <Languages size={14} /> Languages
          </h4>
          <div className="flex gap-2 flex-wrap">
            {expert.languages.map((l) => (
              <span key={l} className="badge bg-white/5 text-gray-300 border border-white/10">{l}</span>
            ))}
          </div>
        </div>
      )}

      {/* Fee + CTA */}
      <div className="glass-strong p-4 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500">Consultation Fee</p>
            <p className="text-2xl font-bold text-primary-400">{formatCurrency(expert.fee)}</p>
            <p className="text-xs text-gray-500">per session</p>
          </div>
          <div className="space-y-2">
            <Button onClick={() => onBook('video')} className="w-full" size="sm" icon={Video}>Book Video Call</Button>
            <Button onClick={() => onBook('voice')} variant="secondary" className="w-full" size="sm" icon={Phone}>Book Voice Call</Button>
            <Button onClick={() => onBook('chat')} variant="secondary" className="w-full" size="sm" icon={MessageSquare}>Book Chat</Button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Clock size={12} /> Next available: <span className="text-green-400 font-semibold">{expert.nextSlot}</span>
      </div>
    </div>
  );
}

export default function ExpertsPage() {
  const navigate = useNavigate();
  const [search,       setSearch]       = useState('');
  const [specialty,    setSpecialty]    = useState('All');
  const [selectedExp,  setSelectedExp]  = useState(null);
  const [paymentExp,   setPaymentExp]   = useState(null);
  const [paymentType,  setPaymentType]  = useState('video');

  const [experts, setExperts] = useState([]);
  useEffect(() => {
    api.get('/experts/').then(({ data }) => setExperts(data.map((e) => ({
      id: e.id, name: e.name, specialty: e.specialty, experience: e.experienceYears,
      rating: e.rating, reviews: e.totalReviews || 342, fee: e.fee, bio: e.bio,
      languages: e.languages || [],
      tags: [],
      education: e.certifications || [],
      travelMode: e.travelMode, available: e.online,
      location: e.travelMode ? 'Available while traveling' : 'Location enabled',
      nextSlot: 'Available today',
      lat: e.travelLat, lng: e.travelLng, travelRadiusKm: e.travelRadiusKm,
    })))).catch(() => setExperts([]));
  }, []);

  const filtered = experts.filter((e) => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.specialty.toLowerCase().includes(search.toLowerCase()) ||
      (e.tags || []).some((t) => t.toLowerCase().includes(search.toLowerCase()));
    const matchSpec = specialty === 'All' || e.specialty === specialty;
    return matchSearch && matchSpec;
  });

  const handleBook = (type) => {
    setPaymentType(type);
    setSelectedExp(null);
    setPaymentExp(selectedExp);
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="md:pl-64 pb-24 md:pb-8">

        <header className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/80 border-b border-white/[0.06] px-5 md:px-8 py-4">
          <div className="max-w-5xl mx-auto">
            <h1 className="text-xl font-bold mb-3">Find an Expert</h1>
            {/* Search */}
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                className="input-field pl-10 pr-4"
                placeholder="Search by name, specialty, or condition…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-5 md:px-8 py-6">
          {/* Specialty filter */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
            {SPECIALTIES.map((s) => (
              <button
                key={s}
                onClick={() => setSpecialty(s)}
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  specialty === s ? 'bg-gradient-to-r from-primary-500 to-accent-500 shadow-glow text-white' : 'glass glass-hover text-gray-300'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Results */}
          <p className="text-sm text-gray-500 mb-4">{filtered.length} expert{filtered.length !== 1 ? 's' : ''} found</p>

          <motion.div
            className="grid md:grid-cols-2 gap-4"
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
          >
            {filtered.map((expert) => (
              <motion.div
                key={expert.id}
                variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
                className="card cursor-pointer group"
                onClick={() => setSelectedExp(expert)}
              >
                <div className="flex gap-4">
                  <ExpertAvatar expert={expert} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold group-hover:text-primary-300 transition-colors">{expert.name}</h3>
                        <p className="text-sm text-primary-400">{expert.specialty}</p>
                      </div>
                      {expert.available ? (
                        <span className="badge bg-green-500/15 text-green-300 border border-green-500/20 flex-shrink-0">● Live</span>
                      ) : (
                        <span className="badge bg-gray-500/15 text-gray-400 border border-gray-500/20 flex-shrink-0">Busy</span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 mt-2 text-sm">
                      <StarRating rating={expert.rating} />
                      <span className="text-gray-500 text-xs">({expert.reviews})</span>
                      <span className="text-gray-500 text-xs">{expert.experience}y exp</span>
                    </div>

                    <div className="flex items-center gap-2 mt-2">
                      <MapPin size={12} className="text-gray-500" />
                      <span className="text-xs text-gray-500 truncate">{expert.location}</span>
                    </div>

                    {expert.education && expert.education.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {expert.education.slice(0, 2).map((cert) => (
                          <span key={cert} className="badge bg-primary-500/8 text-primary-400 border border-primary-500/15 text-[10px]">{cert}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/[0.06]">
                  <div>
                    <p className="text-xs text-gray-500">Consultation fee</p>
                    <p className="font-bold text-primary-400">{formatCurrency(expert.fee)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {expert.travelMode && (
                      <span className="text-xs text-green-400">✈️ Traveling</span>
                    )}
                    <div className="flex gap-1.5">
                      <button
                        onClick={(e) => { e.stopPropagation(); setPaymentExp(expert); setPaymentType('video'); }}
                        className="p-2 glass rounded-lg hover:bg-primary-500/20 transition-all"
                        title="Book video call"
                      >
                        <Video size={14} className="text-primary-400" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setPaymentExp(expert); setPaymentType('voice'); }}
                        className="p-2 glass rounded-lg hover:bg-accent-500/20 transition-all"
                        title="Book voice call"
                      >
                        <Phone size={14} className="text-accent-400" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setPaymentExp(expert); setPaymentType('chat'); }}
                        className="p-2 glass rounded-lg hover:bg-green-500/20 transition-all"
                        title="Book chat"
                      >
                        <MessageSquare size={14} className="text-green-400" />
                      </button>
                    </div>
                    <ChevronRight size={16} className="text-gray-600 group-hover:text-gray-300 transition-colors" />
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {filtered.length === 0 && (
            <div className="text-center py-16">
              <p className="text-4xl mb-3">🔍</p>
              <p className="text-gray-400">No experts found matching your search.</p>
            </div>
          )}
        </main>
      </div>

      {/* Expert profile modal */}
      <Modal
        isOpen={!!selectedExp}
        onClose={() => setSelectedExp(null)}
        title=""
        size="lg"
        showClose
      >
        {selectedExp && (
          <ExpertProfileModal
            expert={selectedExp}
            onClose={() => setSelectedExp(null)}
            onBook={handleBook}
          />
        )}
      </Modal>

      {/* Payment modal */}
      {paymentExp && (
        <PaymentModal
          isOpen={!!paymentExp}
          expert={paymentExp}
          type={paymentType}
          onClose={() => setPaymentExp(null)}
        />
      )}
    </div>
  );
}

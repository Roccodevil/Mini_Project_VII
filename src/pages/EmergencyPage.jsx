import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion } from 'framer-motion';
import {
  MapPin, AlertTriangle, Phone, Navigation,
  Star, Clock, Wifi, WifiOff, ChevronRight
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Button from '../components/common/Button';
import api from '../api/axios';
import toast from 'react-hot-toast';
import EmergencyRoom from '../components/common/EmergencyRoom';

// Fix Leaflet default icon in Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const redIcon = new L.Icon({
  iconUrl:       'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize:      [25, 41],
  iconAnchor:    [12, 41],
  popupAnchor:   [1, -34],
  shadowSize:    [41, 41],
});

const greenIcon = new L.Icon({
  iconUrl:       'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize:      [25, 41],
  iconAnchor:    [12, 41],
  popupAnchor:   [1, -34],
  shadowSize:    [41, 41],
});

export default function EmergencyPage() {
  const [sosActive, setSosActive] = useState(false);
  const [selected,  setSelected]  = useState(null);
  const [locating,  setLocating]  = useState(false);
  const [userLoc,   setUserLoc]   = useState({ lat: 19.076, lng: 72.877 });
  const [locationLabel, setLocationLabel] = useState('Mumbai, Maharashtra');
  const [manualLat, setManualLat] = useState('19.076');
  const [manualLng, setManualLng] = useState('72.877');
  const [doctors, setDoctors] = useState([]);
  const [myEmergencies, setMyEmergencies] = useState([]);
  const [roomRequestId, setRoomRequestId] = useState(null);

  const searchNearby = async (lat, lng) => {
    setUserLoc({ lat, lng });
    setManualLat(String(lat));
    setManualLng(String(lng));
    try {
      const { data } = await api.get('/experts/nearby', { params: { lat, lng, radius_km: 25 } });
      setDoctors(data.map((d) => ({ id: d.id, name: d.name, specialty: d.specialty,
        lat: d.lat, lng: d.lng, distance: d.distance_km, rating: 4.9, available: true,
        address: 'Traveling expert', phone: 'Emergency request via app' })));
      setSosActive(true);
      toast.success(`Location found: ${data.length} nearby expert(s)`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not search nearby experts');
    }
  };

  const handleSOS = () => {
    setLocating(true);
    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setLocating(false);
      toast.error('Location needs HTTPS or http://localhost. Enter coordinates manually below.');
      return;
    }
    if (!navigator.geolocation) {
      setLocating(false);
      toast.error('Geolocation is not supported. Enter coordinates manually below.');
      return;
    }
    navigator.geolocation.getCurrentPosition(async (position) => {
      await searchNearby(position.coords.latitude, position.coords.longitude);
      setLocating(false);
    }, (error) => {
      setLocating(false);
      const message = error.code === 1 ? 'Location permission denied. Enable it or enter coordinates manually.'
        : error.code === 2 ? 'Location unavailable. Enter coordinates manually.'
        : 'Location request timed out. Try again or enter coordinates manually.';
      toast.error(message);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  };

  const handleManualLocation = () => {
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      toast.error('Enter valid latitude and longitude');
      return;
    }
    searchNearby(lat, lng);
  };

  useEffect(() => {
    searchNearby(19.076, 72.877);
  }, []);

  useEffect(() => {
    if (sosActive && userLoc) {
      api.get('/experts/nearby', { params: { lat: userLoc.lat, lng: userLoc.lng, radius_km: 25 } })
        .then(({ data }) => setDoctors(data.map((d) => ({ id: d.id, name: d.name, specialty: d.specialty,
          lat: d.lat, lng: d.lng, distance: d.distance_km, rating: 4.9, available: true,
          address: 'Traveling expert', phone: 'Emergency request via app' }))))
        .catch(() => setDoctors([]));
    }
  }, [sosActive]);

  // Poll to keep emergency status up to date
  useEffect(() => {
    const loadMyEmergencies = () => api.get('/emergency/').then(({ data }) => setMyEmergencies(data)).catch(() => setMyEmergencies([]));
    loadMyEmergencies();
    const timer = window.setInterval(loadMyEmergencies, 2500);
    return () => window.clearInterval(timer);
  }, [sosActive]);

  const acceptedRequests = [...myEmergencies]
    .filter((item) => item.status === 'accepted')
    .sort((a, b) => (b.id || 0) - (a.id || 0));

  useEffect(() => {
    if (acceptedRequests.length > 0 && !roomRequestId) {
      setRoomRequestId(acceptedRequests[0].id);
    }
  }, [acceptedRequests.length, roomRequestId]);

  // Auto-close room if the current emergency is no longer accepted
  useEffect(() => {
    if (roomRequestId) {
      const currentEmergency = myEmergencies.find((e) => e.id === roomRequestId);
      if (!currentEmergency || currentEmergency.status !== 'accepted') {
        setRoomRequestId(null);
      }
    }
  }, [myEmergencies, roomRequestId]);

  const available = doctors.filter((d) => d.available);

  const sendEmergency = async (doctor) => {
    try {
      const { data } = await api.post('/emergency/', { expert_id: doctor.id, lat: userLoc.lat, lng: userLoc.lng,
        message: 'Emergency assistance requested through HealthAI' });
      setMyEmergencies((rows) => [{ id: data.id, status: 'pending', expertId: doctor.id, message: data.message }, ...rows]);
      toast.success(`Emergency request sent to ${doctor.name}. Waiting for acceptance.`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not send emergency request');
    }
  };

  // Close emergency room when SOS is deactivated
  useEffect(() => {
    if (!sosActive && roomRequestId) {
      setRoomRequestId(null);
    }
  }, [sosActive, roomRequestId]);

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Sticky accepted-emergency banner — always visible at the top */}
      {acceptedRequests.length > 0 && (
        <div className="sticky top-0 z-30 md:ml-64">
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-green-900/80 backdrop-blur-xl border-b border-green-500/30 px-5 md:px-8 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-green-300">Expert accepted your emergency request</p>
                <p className="text-xs text-green-400/70">Open the response room to chat and share locations.</p>
              </div>
            </div>
            <button
              onClick={() => setRoomRequestId(acceptedRequests[0].id)}
              className="flex-shrink-0 px-4 py-2 rounded-xl bg-green-500 hover:bg-green-400 text-dark-900 text-sm font-bold transition-all"
            >
              Open Room
            </button>
          </motion.div>
        </div>
      )}

      <div className="md:pl-64 pb-24 md:pb-8">

        <header className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/80 border-b border-white/[0.06] px-5 md:px-8 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                <AlertTriangle className="text-red-400" size={20} />
                Emergency Mode
              </h1>
              <p className="text-sm text-gray-400">Find doctors near you instantly</p>
            </div>
            {sosActive ? (
              <button
                onClick={() => setSosActive(false)}
                className="px-4 py-2 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 text-sm font-semibold flex items-center gap-2 animate-pulse"
              >
                <span className="w-2 h-2 rounded-full bg-red-400" /> SOS Active
              </button>
            ) : (
              <Button
                onClick={handleSOS}
                loading={locating}
                className="!from-red-500 !to-orange-500 !shadow-glow-red"
              >
                🆘 Activate SOS
              </Button>
            )}
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-5 md:px-8 py-6">
          <div className="grid lg:grid-cols-[1fr_380px] gap-5">

            {/* Map */}
            <div className="card !p-0 overflow-hidden min-h-[400px] lg:min-h-[500px] relative">
              <MapContainer
                center={[userLoc.lat, userLoc.lng]}
                zoom={14}
                style={{ height: '100%', minHeight: 400, width: '100%', background: '#0f172a' }}
                zoomControl={false}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                />

                {/* User location */}
                <Marker position={[userLoc.lat, userLoc.lng]} icon={redIcon}>
                  <Popup>
                    <div style={{ background: '#0f172a', color: '#fff', borderRadius: 8, padding: '8px 12px', border: '1px solid rgba(239,68,68,0.3)' }}>
                      <strong>📍 Your Location</strong>
                    </div>
                  </Popup>
                </Marker>

                {/* SOS radius */}
                {sosActive && (
                  <Circle
                    center={[userLoc.lat, userLoc.lng]}
                    radius={2000}
                    pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.05, weight: 1, dashArray: '5 5' }}
                  />
                )}

                {/* Doctor pins */}
                {doctors.map((doc) => (
                  <Marker
                    key={doc.id}
                    position={[doc.lat, doc.lng]}
                    icon={doc.available ? greenIcon : undefined}
                    eventHandlers={{ click: () => setSelected(doc) }}
                  >
                    <Popup>
                      <div style={{ background: '#0f172a', color: '#fff', borderRadius: 8, padding: '8px 12px', border: '1px solid rgba(59,130,246,0.3)', minWidth: 200 }}>
                        <p style={{ fontWeight: 700, fontSize: 14 }}>{doc.name}</p>
                        <p style={{ color: '#94a3b8', fontSize: 12, margin: '2px 0' }}>{doc.specialty}</p>
                        <p style={{ color: doc.available ? '#34d399' : '#ef4444', fontSize: 12 }}>
                          {doc.available ? '● Available' : '● Unavailable'} · {doc.distance} km
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                <RecenterMap lat={userLoc.lat} lng={userLoc.lng} />
              </MapContainer>

              {/* Map overlay info */}
              <div className="absolute top-3 left-3 right-3 flex gap-2 z-[1000]">
                <div className="glass px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5">
                  <Navigation size={12} className="text-primary-400" />
                  {locationLabel}
                </div>
                <div className="glass px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 ml-auto">
                  <span className="w-2 h-2 rounded-full bg-green-400" />
                  {available.length} available nearby
                </div>
              </div>

              {/* Manual location inputs */}
              <div className="absolute bottom-3 left-3 right-3 z-[1000] flex gap-2">
                <input aria-label="Latitude" className="input-field !py-2 !text-xs max-w-28" value={manualLat} onChange={(e) => setManualLat(e.target.value)} />
                <input aria-label="Longitude" className="input-field !py-2 !text-xs max-w-28" value={manualLng} onChange={(e) => setManualLng(e.target.value)} />
                <button onClick={handleManualLocation} className="btn-secondary !py-2 !px-3 text-xs whitespace-nowrap">Use location</button>
              </div>
            </div>

            {/* Doctor list */}
            <div className="space-y-3">
              <h2 className="font-semibold text-gray-300 text-sm">Nearby Doctors</h2>
              {doctors.map((doc) => (
                <motion.div
                  key={doc.id}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`card cursor-pointer transition-all ${selected?.id === doc.id ? 'ring-2 ring-primary-500' : ''}`}
                  onClick={() => setSelected(doc)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm truncate">{doc.name}</p>
                        {doc.available
                          ? <span className="badge bg-green-500/15 text-green-300 border border-green-500/25 flex-shrink-0">● Live</span>
                          : <span className="badge bg-gray-500/15 text-gray-500 border border-gray-500/20 flex-shrink-0">● Offline</span>}
                      </div>
                      <p className="text-xs text-primary-400 mt-0.5">{doc.specialty}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                        <span className="flex items-center gap-1"><MapPin size={10} /> {doc.distance} km</span>
                        <span className="flex items-center gap-1"><Star size={10} className="text-yellow-400" /> {doc.rating}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 truncate">{doc.address}</p>
                    </div>
                    <ChevronRight size={16} className="text-gray-600 mt-1 flex-shrink-0" />
                  </div>

                  {selected?.id === doc.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-3 pt-3 border-t border-white/[0.07] space-y-2"
                    >
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); sendEmergency(doc); }}
                          className="btn-primary flex-1 !py-2 text-sm flex items-center justify-center gap-1.5"
                        >
                          <Phone size={14} /> Request Help
                        </button>
                        <a
                          href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userLoc.lat}%2C${userLoc.lng}%3B${doc.lat}%2C${doc.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary flex-1 !py-2 text-sm flex items-center justify-center gap-1.5"
                        >
                          <Navigation size={14} /> Navigate
                        </a>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Travel mode info */}
          <div className="mt-6 card">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
                ✈️
              </div>
              <div>
                <h3 className="font-semibold text-sm">Travel Mode — For Experts</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Experts can toggle "Available while traveling" in their dashboard to appear in emergency searches across any location.
                </p>
              </div>
            </div>
          </div>

          {/* Emergency room */}
          {roomRequestId && (
            <EmergencyRoom requestId={roomRequestId} onClose={() => setRoomRequestId(null)} />
          )}
        </main>
      </div>
    </div>
  );
}

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
}

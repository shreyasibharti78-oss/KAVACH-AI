import { useState, useEffect, useRef, useCallback } from 'react';
import { MapPin, Navigation, ExternalLink, Radio, AlertTriangle, Users, Clock } from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { saveOfflineCache } from '../utils/offlineSafety';

export default function LiveLocationPage() {
  const { socket } = useSocket();
  const { user, updateProfile } = useAuth();
  const watchIdRef = useRef(null);

  const [contacts, setContacts] = useState([]);
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [stopOnCancel, setStopOnCancel] = useState(user?.stopLocationOnCancel ?? true);

  const [location, setLocation] = useState({
    isSharing: false,
    latitude: null,
    longitude: null,
    accuracy: null,
    googleMapsUrl: '',
    durationMinutes: 30,
    expiresAt: null,
    triggeredBySOS: false,
    lastUpdatedAt: null,
  });
  const [error, setError] = useState('');
  const [requesting, setRequesting] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const [locRes, cRes] = await Promise.all([api.get('/location/status'), api.get('/contacts')]);
      const loc = locRes.data.data.location;
      if (loc) {
        setLocation(loc);
        if (loc.durationMinutes) setDurationMinutes(loc.durationMinutes);
        if (loc.sharedWithContactIds?.length) {
          setSelectedContacts(loc.sharedWithContactIds.map((c) => c._id || c));
        }
      }
      const contactList = cRes.data.data.contacts || [];
      setContacts(contactList);
      if (!loc?.sharedWithContactIds?.length && contactList.length) {
        setSelectedContacts(contactList.map((c) => c._id));
      }
    } catch {
      // handled
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (!socket) return;
    const handler = (updated) => setLocation(updated);
    socket.on('location:synced', handler);
    return () => socket.off('location:synced', handler);
  }, [socket]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const pushCoordsToServer = async (coords, sharingState) => {
    const payload = {
      isSharing: sharingState,
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: Math.round(coords.accuracy),
      durationMinutes,
      sharedWithContactIds: selectedContacts,
    };
    const { data } = await api.post('/location/share', payload);
    setLocation(data.data.location);
    saveOfflineCache({
      location: {
        latitude: coords.latitude,
        longitude: coords.longitude,
        locationAccuracy: Math.round(coords.accuracy),
        googleMapsUrl: data.data.location.googleMapsUrl,
        timestamp: new Date().toISOString(),
      },
    });

    if (socket && sharingState) {
      socket.emit('location:update', payload);
    }
  };

  const startLiveSharing = () => {
    setError('');
    if (!navigator.geolocation) {
      return setError('Browser Geolocation API is not supported on this device.');
    }
    setRequesting(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setRequesting(false);
        if (!user?.preferences?.locationConsent) {
          updateProfile({ preferences: { ...(user?.preferences || {}), locationConsent: true } }).catch(
            () => null
          );
        }
        await pushCoordsToServer(pos.coords, true);

        watchIdRef.current = navigator.geolocation.watchPosition(
          (watchPos) => {
            pushCoordsToServer(watchPos.coords, true).catch(() => null);
          },
          (watchErr) => {
            setError(`Location stream warning: ${watchErr.message}`);
          },
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
        );
      },
      (err) => {
        setRequesting(false);
        setError(
          err.code === 1
            ? 'Location permission was denied. Enable browser location access to share coordinates.'
            : `Unable to acquire GPS fix: ${err.message}`
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const stopLiveSharing = async () => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    try {
      const { data } = await api.post('/location/share', { isSharing: false });
      setLocation(data.data.location);
    } catch {
      setLocation((prev) => ({ ...prev, isSharing: false }));
    }
  };

  const toggleContact = (id) => {
    setSelectedContacts((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStopOnCancelToggle = async (checked) => {
    setStopOnCancel(checked);
    await updateProfile({ stopLocationOnCancel: checked }).catch(() => null);
  };

  return (
    <div className="space-y-6 pb-16 lg:pb-0">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MapPin className="w-6 h-6 text-[#FFB020]" />
          <span>Advanced Live Location Sharing</span>
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Consent-first GPS sharing with trusted contacts, configurable duration, and Socket.io live sync.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FF4757]/12 border border-[#FF4757]/40 text-xs text-[#FF4757] flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="glass-card-glow rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                location.isSharing
                  ? 'bg-[#00E5A8]/15 text-[#00E5A8] border border-[#00E5A8]/40'
                  : 'bg-white/5 text-[#94A3B8] border border-white/10'
              }`}
            >
              <Radio className={`w-6 h-6 ${location.isSharing ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold">
                  Status:{' '}
                  <span className={location.isSharing ? 'text-[#00E5A8]' : 'text-[#94A3B8]'}>
                    {location.isSharing ? 'Live Sharing Active' : 'Sharing Paused (Opt-In)'}
                  </span>
                </p>
                {location.triggeredBySOS && location.isSharing && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FF4757]/20 text-[#FF4757] text-[10px] font-bold">
                    SOS-TRIGGERED
                  </span>
                )}
              </div>
              <p className="text-xs text-[#94A3B8]">
                Location is never collected secretly. Stops automatically when timer expires or manually stopped.
              </p>
            </div>
          </div>

          {!location.isSharing ? (
            <button
              onClick={startLiveSharing}
              disabled={requesting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold text-sm cursor-pointer disabled:opacity-50"
            >
              <Navigation className="w-4 h-4" />
              <span>{requesting ? 'Requesting GPS...' : 'Start Sharing'}</span>
            </button>
          ) : (
            <button
              onClick={stopLiveSharing}
              className="px-5 py-2.5 rounded-xl bg-[#FF4757] text-white font-semibold text-sm cursor-pointer"
            >
              Stop Sharing
            </button>
          )}
        </div>

        {/* Duration & Trusted Contacts Controls */}
        <div className="grid md:grid-cols-2 gap-4 p-4 rounded-xl bg-[#080D19]/70 border border-white/10">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#CBD5E1] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#00B8FF]" /> Sharing Duration
            </label>
            <div className="flex flex-wrap gap-2">
              {[15, 30, 60, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDurationMinutes(m)}
                  className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${
                    durationMinutes === m
                      ? 'bg-[#00B8FF]/15 border-[#00B8FF] text-[#00B8FF]'
                      : 'bg-[#101827] border-white/10 text-[#94A3B8]'
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-[#94A3B8] pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={stopOnCancel}
                onChange={(e) => handleStopOnCancelToggle(e.target.checked)}
                className="accent-[#00E5A8]"
              />
              <span>Stop location sharing automatically when SOS is cancelled</span>
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#CBD5E1] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#00E5A8]" /> Selected Trusted Contacts
            </label>
            {contacts.length === 0 ? (
              <p className="text-xs text-[#64748B]">Add emergency contacts to select recipients.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {contacts.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => toggleContact(c._id)}
                    className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${
                      selectedContacts.includes(c._id)
                        ? 'bg-[#00E5A8]/15 border-[#00E5A8] text-[#00E5A8]'
                        : 'bg-[#101827] border-white/10 text-[#94A3B8]'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Telemetry Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#080D19]/80 border border-white/10">
            <p className="text-xs text-[#94A3B8]">Latitude</p>
            <p className="text-lg font-mono font-bold text-[#F8FAFC] mt-1">
              {location.latitude !== null ? location.latitude.toFixed(6) : '—'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#080D19]/80 border border-white/10">
            <p className="text-xs text-[#94A3B8]">Longitude</p>
            <p className="text-lg font-mono font-bold text-[#F8FAFC] mt-1">
              {location.longitude !== null ? location.longitude.toFixed(6) : '—'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#080D19]/80 border border-white/10">
            <p className="text-xs text-[#94A3B8]">GPS Accuracy</p>
            <p className="text-lg font-mono font-bold text-[#00E5A8] mt-1">
              {location.accuracy !== null ? `±${location.accuracy} m` : '—'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#080D19]/80 border border-white/10">
            <p className="text-xs text-[#94A3B8]">Last Updated / Expires</p>
            <p className="text-xs font-mono text-[#CBD5E1] mt-1.5">
              {location.lastUpdatedAt ? new Date(location.lastUpdatedAt).toLocaleTimeString() : 'Never'}
            </p>
            {location.expiresAt && location.isSharing && (
              <p className="text-[11px] font-mono text-[#FFB020]">
                Ends: {new Date(location.expiresAt).toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>

        {location.googleMapsUrl && (
          <div className="p-4 rounded-xl bg-[#101827] border border-[#00B8FF]/30 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[#94A3B8]">Shareable Google Maps Link</p>
              <p className="text-sm font-mono text-[#00B8FF] truncate">{location.googleMapsUrl}</p>
            </div>
            <a
              href={location.googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00B8FF]/15 text-[#00B8FF] text-xs font-semibold hover:bg-[#00B8FF]/25"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Mic,
  MicOff,
  AlertOctagon,
  MapPin,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Save,
  Info,
  Volume2,
  PhoneCall,
  WifiOff,
  Wifi,
  Shield,
  MessageSquare,
  Users,
  Navigation,
  Clock,
  FlaskConical,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { playEmergencyTone, playChime } from '../utils/audioAlert';
import {
  useNetworkStatus,
  saveOfflineCache,
  getOfflineCache,
  queueOfflineSosAction,
  getOfflineSosQueue,
  clearOfflineSosQueue,
} from '../utils/offlineSafety';
import KavachSafetyAI from '../components/KavachSafetyAI';

const EXAMPLE_PHRASES = ['KAVACH HELP', 'I NEED HELP', 'EMERGENCY', 'KAVACH HELP ME'];

export default function VoiceSOSPage() {
  const { user, updateProfile } = useAuth();
  const { isOnline } = useNetworkStatus();
  const demoMode = Boolean(user?.preferences?.demoMode);

  const [phrase, setPhrase] = useState(user?.voicePhrase || 'KAVACH HELP ME');
  const [countdownSetting, setCountdownSetting] = useState(user?.sosCountdownSeconds ?? 5);
  const [preventAccidental, setPreventAccidental] = useState(user?.sosPreventAccidental ?? true);
  const [smsAuthorized, setSmsAuthorized] = useState(
    Boolean(user?.preferences?.smsAlertsAuthorized)
  );
  const [safeTestMode, setSafeTestMode] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const recognitionRef = useRef(null);
  const listeningIntendedRef = useRef(false);
  const countdownIntervalRef = useRef(null);

  const [micStatus, setMicStatus] = useState(
    SpeechRecognition ? 'Permission Required' : 'Speech Recognition Unsupported in Browser'
  );
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [sosStatus, setSosStatus] = useState('SOS Ready');

  // 5-second cancellation countdown state
  const [countdownLeft, setCountdownLeft] = useState(null);
  const [pendingTriggerMeta, setPendingTriggerMeta] = useState(null);

  // Contacts, Location, Police & History
  const [contacts, setContacts] = useState([]);
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const [preferredCallContactId, setPreferredCallContactId] = useState('');
  const [confirm112, setConfirm112] = useState(false);
  const [callStatusNote, setCallStatusNote] = useState('Ready (One-Tap Device Dialer)');

  const [gpsLocation, setGpsLocation] = useState(null);
  const [locationShareStatus, setLocationShareStatus] = useState(null);
  const [nearestPolice, setNearestPolice] = useState([]);
  const [activeEvent, setActiveEvent] = useState(null);
  const [history, setHistory] = useState([]);
  const [smsProvider, setSmsProvider] = useState({ configured: false, provider: 'none' });
  const [testSmsFeedback, setTestSmsFeedback] = useState(null);
  const [safeUpdateFeedback, setSafeUpdateFeedback] = useState('');
  const [offlineQueueCount, setOfflineQueueCount] = useState(getOfflineSosQueue().length);
  const [triggering, setTriggering] = useState(false);

  const offlineCache = getOfflineCache();

  const loadSafetyContext = useCallback(async () => {
    if (!isOnline) {
      if (offlineCache.contacts) setContacts(offlineCache.contacts);
      if (offlineCache.location) setGpsLocation(offlineCache.location);
      return;
    }

    try {
      const [cRes, hRes, lRes] = await Promise.all([
        api.get('/contacts'),
        api.get('/emergency/history'),
        api.get('/location/status'),
      ]);

      const fetchedContacts = cRes.data.data.contacts || [];
      setContacts(fetchedContacts);
      setHistory(hRes.data.data.history || []);
      setSmsProvider(hRes.data.data.smsProvider || { configured: false, provider: 'none' });
      setLocationShareStatus(lRes.data.data.location || null);

      const savedIds = user?.selectedEmergencyContactIds?.length
        ? user.selectedEmergencyContactIds
        : fetchedContacts.map((c) => c._id);
      setSelectedContactIds(savedIds);

      const primary = fetchedContacts.find((c) => c.isPrimary) || fetchedContacts[0];
      if (primary) setPreferredCallContactId(primary._id);

      saveOfflineCache({
        contacts: fetchedContacts,
        primaryContact: primary || null,
        preferredPoliceStation: user?.preferredPoliceStation || null,
      });

      // Flush queued offline SOS intentions if reconnected
      const queued = getOfflineSosQueue();
      if (queued.length > 0) {
        clearOfflineSosQueue();
        setOfflineQueueCount(0);
      }
    } catch {
      if (offlineCache.contacts) setContacts(offlineCache.contacts);
    }
  }, [isOnline, user?.selectedEmergencyContactIds, user?.preferredPoliceStation]);

  useEffect(() => {
    loadSafetyContext();
  }, [loadSafetyContext]);

  useEffect(() => {
    return () => {
      listeningIntendedRef.current = false;
      recognitionRef.current?.stop();
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, []);

  const getBrowserCoords = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) return resolve({ available: false });
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            available: true,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            locationAccuracy: Math.round(pos.coords.accuracy),
            googleMapsUrl: `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`,
            timestamp: new Date().toISOString(),
          };
          setGpsLocation(coords);
          saveOfflineCache({ location: coords });
          resolve(coords);
        },
        () => resolve({ available: false }),
        { enableHighAccuracy: true, timeout: 7000 }
      );
    });

  // Load current GPS & nearest police station snippet if permitted
  const refreshLocationAndPolice = async () => {
    const loc = await getBrowserCoords();
    if (loc.available && isOnline) {
      try {
        const { data } = await api.get('/police/nearby', {
          params: { lat: loc.latitude, lng: loc.longitude, radiusKm: 5 },
        });
        setNearestPolice((data.data.stations || []).slice(0, 3));
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((res) => {
          if (res.state === 'granted') refreshLocationAndPolice();
        })
        .catch(() => null);
    }
  }, []);

  const dispatchSOSNow = async ({ activationType = 'manual', phraseUsed = '' }) => {
    if (triggering) return;
    setTriggering(true);
    setCountdownLeft(null);
    setPendingTriggerMeta(null);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

    setSosStatus('Emergency Activated');
    if (user?.preferences?.soundAlerts !== false) playEmergencyTone();

    const loc = await getBrowserCoords();

    if (!isOnline) {
      const count = queueOfflineSosAction({
        activationType,
        phraseDetected: phraseUsed,
        location: loc.available ? loc : offlineCache.location || null,
      });
      setOfflineQueueCount(count);
      setSosStatus('Limited Offline Mode');
      setTriggering(false);
      return;
    }

    try {
      const requestId = `sos-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const { data } = await api.post('/emergency/activate', {
        activationType,
        phraseDetected: phraseUsed,
        latitude: loc.available ? loc.latitude : null,
        longitude: loc.available ? loc.longitude : null,
        locationAccuracy: loc.available ? loc.locationAccuracy : null,
        simulateOnly: demoMode,
        isSafeTest: safeTestMode,
        requestId,
        selectedContactIds,
      });

      const evt = data.data.event;
      setActiveEvent(evt);
      setSosStatus(evt.alertStatus);
      loadSafetyContext();
    } catch {
      setSosStatus('Emergency Activated');
    } finally {
      setTriggering(false);
    }
  };

  const beginSOSWorkflow = (activationType = 'manual', phraseUsed = '') => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

    const shouldCountdown =
      preventAccidental && countdownSetting > 0 && (activationType === 'voice' || user?.sosConfirmBeforeTrigger);

    if (!shouldCountdown) {
      dispatchSOSNow({ activationType, phraseUsed });
      return;
    }

    if (user?.preferences?.soundAlerts !== false) playChime();
    setSosStatus('Pending Countdown');
    setPendingTriggerMeta({ activationType, phraseUsed });
    setCountdownLeft(countdownSetting);

    let remaining = countdownSetting;
    countdownIntervalRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(countdownIntervalRef.current);
        setCountdownLeft(null);
        dispatchSOSNow({ activationType, phraseUsed });
      } else {
        setCountdownLeft(remaining);
      }
    }, 1000);
  };

  const cancelPendingCountdown = async () => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    setCountdownLeft(null);
    setPendingTriggerMeta(null);
    setSosStatus(isListening ? 'Listening' : 'SOS Ready');
    if (isOnline) {
      await api
        .post('/emergency/cancel', {
          preventedBeforeDispatch: true,
          reason: 'Cancelled within cancellation window before alert dispatch.',
        })
        .catch(() => null);
      loadSafetyContext();
    }
  };

  const startListening = async () => {
    if (!SpeechRecognition) {
      setMicStatus('Unsupported — Use Manual SOS or Chrome/Edge');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicStatus('Granted & Active');

      if (!user?.preferences?.micConsent) {
        updateProfile({ preferences: { ...(user?.preferences || {}), micConsent: true } }).catch(
          () => null
        );
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        setSosStatus('Listening');
      };

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        const cleaned = combined.trim();
        setTranscript(cleaned);

        const target = phrase.trim().toUpperCase();
        if (target && cleaned.toUpperCase().includes(target) && countdownLeft === null) {
          beginSOSWorkflow('voice', cleaned);
        }
      };

      recognition.onerror = (err) => {
        setMicStatus(`Error: ${err.error}`);
        setIsListening(false);
        setSosStatus('SOS Ready');
      };

      recognition.onend = () => {
        if (listeningIntendedRef.current) {
          try {
            recognition.start();
          } catch {
            setIsListening(false);
            setSosStatus('SOS Ready');
          }
        } else {
          setIsListening(false);
          if (!activeEvent) setSosStatus('SOS Ready');
        }
      };

      listeningIntendedRef.current = true;
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setMicStatus('Microphone Permission Denied');
      setIsListening(false);
    }
  };

  const stopListening = () => {
    listeningIntendedRef.current = false;
    recognitionRef.current?.stop();
    setIsListening(false);
    setMicStatus('Stopped by User');
    setSosStatus('SOS Ready');
  };

  const saveSafetyControls = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await updateProfile({
        voicePhrase: phrase.trim().toUpperCase(),
        sosCountdownSeconds: Number(countdownSetting),
        sosPreventAccidental: preventAccidental,
        selectedEmergencyContactIds: selectedContactIds,
        preferences: {
          ...(user?.preferences || {}),
          smsAlertsAuthorized: smsAuthorized,
        },
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCancelAfterDispatch = async () => {
    if (!activeEvent) return;
    try {
      const { data } = await api.post('/emergency/cancel', { eventId: activeEvent._id });
      setActiveEvent(data.data.event);
      setSosStatus('Cancelled');
      loadSafetyContext();
    } catch {
      // handled
    }
  };

  const handleSendSafeUpdate = async (eventId) => {
    setSafeUpdateFeedback('');
    try {
      await api.post('/emergency/send-update', {
        eventId: eventId || activeEvent?._id,
        note: 'False alarm — I am safe.',
      });
      setSafeUpdateFeedback('Safe Update notification processed for your selected contacts.');
      loadSafetyContext();
    } catch (err) {
      setSafeUpdateFeedback(err.response?.data?.message || 'Unable to send safe update.');
    }
  };

  const handleSafeTestSms = async (dryRun = true) => {
    setTestSmsFeedback(null);
    try {
      const { data } = await api.post('/emergency/test-sms', {
        contactId: preferredCallContactId || undefined,
        dryRun,
      });
      setTestSmsFeedback(data.data);
    } catch (err) {
      setTestSmsFeedback({ error: err.response?.data?.message || 'Test SMS failed.' });
    }
  };

  const initiatePhoneCall = async (label, phone) => {
    setCallStatusNote(`Dialer opened for ${label} (${phone})`);
    if (isOnline) {
      api
        .post('/emergency/call-log', {
          targetLabel: label,
          phone,
          eventId: activeEvent?._id,
        })
        .catch(() => null);
    }
    window.location.href = `tel:${phone}`;
  };

  const toggleContactSelection = (id) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const primaryContact = contacts.find((c) => c.isPrimary) || contacts[0] || null;
  const preferredCallContact =
    contacts.find((c) => c._id === preferredCallContactId) || primaryContact;
  const displayLocation = gpsLocation || offlineCache.location || null;

  return (
    <div className="space-y-6 pb-16 lg:pb-0">
      {/* Header & Online/Offline Mode Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-[#FF4757]" />
            <span>Voice SOS & Emergency Command Center</span>
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Voice-activated alerts, SMS gateway, one-tap calling, live GPS, and nearby police assistance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
              isOnline
                ? 'bg-[#00E5A8]/12 border-[#00E5A8]/40 text-[#00E5A8]'
                : 'bg-[#FF4757]/15 border-[#FF4757]/50 text-[#FF4757]'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online Emergency Mode' : 'Limited Offline Mode'}</span>
          </span>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#141F32] border border-white/10 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={safeTestMode}
              onChange={(e) => setSafeTestMode(e.target.checked)}
              className="accent-[#FFB020]"
            />
            <FlaskConical className="w-3.5 h-3.5 text-[#FFB020]" />
            <span className="text-[#CBD5E1]">Safe Test Mode</span>
          </label>
        </div>
      </div>

      {/* Offline Mode Warning & Capability Matrix */}
      {!isOnline && (
        <div className="p-4 rounded-2xl bg-[#FF4757]/12 border border-[#FF4757]/45 space-y-2 text-xs">
          <p className="font-bold text-[#FF4757] flex items-center gap-2">
            <WifiOff className="w-4 h-4" /> OFFLINE EMERGENCY MODE ACTIVE
          </p>
          <p className="text-[#F8FAFC]">
            Internet connectivity is unavailable. Cached emergency contacts ({contacts.length}), last known location, and direct device telephone calling (<code className="px-1 bg-black/40 rounded">tel:</code>) remain available. Server SMS, live Socket.io location sync, and AI chat require network connectivity (background voice/SMS offline requires native Android capabilities).
          </p>
          {offlineQueueCount > 0 && (
            <p className="text-[#FFB020]">
              Queued offline SOS events awaiting connection sync: {offlineQueueCount}
            </p>
          )}
        </div>
      )}

      {/* Browser Limitation Notice */}
      <div className="p-3.5 rounded-2xl bg-[#FFB020]/10 border border-[#FFB020]/30 flex items-start gap-3 text-xs text-[#FDE68A]">
        <Info className="w-4 h-4 text-[#FFB020] shrink-0 mt-0.5" />
        <p>
          <strong>Platform Capabilities:</strong> Browser speech recognition listens <strong>only</strong> while this tab is open and you explicitly grant mic consent; it cannot run in the background when the browser is suspended or the device is locked (which requires a native Android service). SMS alerts are marked Sent only when confirmed by Twilio / Fast2SMS.
        </p>
      </div>

      {/* 5-Second Cancellation Window Banner */}
      {countdownLeft !== null && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-5 rounded-2xl bg-[#FF4757]/20 border-2 border-[#FF4757] flex flex-wrap items-center justify-between gap-4 shadow-[0_0_30px_rgba(255,71,87,0.35)]"
        >
          <div>
            <p className="text-base font-extrabold text-[#FF4757]">
              Dispatching SOS Alerts in {countdownLeft} second{countdownLeft === 1 ? '' : 's'}...
            </p>
            <p className="text-xs text-[#F8FAFC] mt-0.5">
              Accidental trigger prevention active ({pendingTriggerMeta?.activationType} trigger). Cancel now to stop alerts before sending.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={cancelPendingCountdown}
              className="px-4 py-2.5 rounded-xl bg-white text-[#080D19] text-xs font-extrabold cursor-pointer"
            >
              CANCEL PENDING SOS
            </button>
            <button
              type="button"
              onClick={() => dispatchSOSNow(pendingTriggerMeta || { activationType: 'manual' })}
              className="px-4 py-2.5 rounded-xl bg-[#FF4757] text-white text-xs font-bold cursor-pointer"
            >
              Send Immediately
            </button>
          </div>
        </motion.div>
      )}

      {/* 6-Card Advanced Emergency Dashboard Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* A. SOS Activation Card */}
        <div className="lg:col-span-2 glass-card rounded-3xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">A. SOS Activation & Voice Trigger</h2>
              <p className="text-xs text-[#94A3B8]">
                Mic: <span className="text-[#F8FAFC]">{micStatus}</span> • Status:{' '}
                <span className="text-[#00E5A8] font-semibold">{sosStatus}</span>
              </p>
            </div>
            {isListening && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00E5A8]/15 border border-[#00E5A8]/40">
                {[0, 1, 2, 3].map((bar) => (
                  <motion.span
                    key={bar}
                    animate={{ height: [6, 16, 6] }}
                    transition={{ duration: 0.7, repeat: Infinity, delay: bar * 0.15 }}
                    className="w-1 rounded-full bg-[#00E5A8]"
                  />
                ))}
                <span className="text-[11px] font-semibold text-[#00E5A8] ml-1">LISTENING</span>
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-6 items-center">
            {/* Large SOS Ring */}
            <div className="flex flex-col items-center text-center">
              <div className="relative w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center">
                <motion.div
                  animate={{ scale: [1, 1.15, 1], opacity: [0.45, 0.12, 0.45] }}
                  transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute inset-0 rounded-full border-2 border-[#FF4757]/50 bg-[#FF4757]/10"
                />
                <button
                  type="button"
                  onClick={() => dispatchSOSNow({ activationType: 'manual' })}
                  disabled={triggering}
                  className="relative z-10 w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-gradient-to-br from-[#FF4757] to-[#b91c1c] text-white font-extrabold shadow-[0_0_40px_rgba(255,71,87,0.55)] hover:scale-105 active:scale-95 transition flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <AlertOctagon className="w-9 h-9" />
                  <span className="text-xl tracking-wider">SOS</span>
                  <span className="text-[11px] font-medium opacity-90">
                    {safeTestMode ? 'Safe Test' : demoMode ? 'KAVACH Preview' : 'Immediate Alert'}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap justify-center gap-2.5 mt-4">
                {!isListening ? (
                  <button
                    type="button"
                    onClick={startListening}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00E5A8] text-[#080D19] text-xs font-bold cursor-pointer"
                  >
                    <Mic className="w-4 h-4" /> Enable Voice Listening
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopListening}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF4757] text-white text-xs font-bold cursor-pointer"
                  >
                    <MicOff className="w-4 h-4" /> Stop Listening
                  </button>
                )}

                {activeEvent && activeEvent.alertStatus !== 'Cancelled' && (
                  <button
                    type="button"
                    onClick={handleCancelAfterDispatch}
                    className="px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold hover:bg-white/20 cursor-pointer"
                  >
                    Cancel Active SOS
                  </button>
                )}
              </div>

              {transcript && (
                <p className="mt-3 text-xs font-mono text-[#94A3B8] bg-[#080D19] px-3 py-1.5 rounded-lg border border-white/10 max-w-full truncate">
                  Heard: &ldquo;{transcript}&rdquo;
                </p>
              )}
            </div>

            {/* Voice Phrase & Fake SOS Prevention Controls */}
            <form onSubmit={saveSafetyControls} className="space-y-3.5 bg-[#080D19]/60 p-4 rounded-2xl border border-white/10">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5A8]">
                <Volume2 className="w-4 h-4" /> Voice & Accidental Trigger Controls
              </div>

              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">Emergency Trigger Phrase</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#101827] border border-white/10 text-xs font-mono uppercase"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {EXAMPLE_PHRASES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setPhrase(ex)}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 hover:bg-[#00E5A8]/15 text-[#CBD5E1] cursor-pointer"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[11px] text-[#94A3B8] mb-1">Cancellation Window</label>
                  <select
                    value={countdownSetting}
                    onChange={(e) => setCountdownSetting(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#101827] border border-white/10 text-xs"
                  >
                    <option value={0}>0s (Instant)</option>
                    <option value={5}>5 seconds (Recommended)</option>
                    <option value={10}>10 seconds</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-[11px] text-[#CBD5E1] pb-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preventAccidental}
                      onChange={(e) => setPreventAccidental(e.target.checked)}
                      className="accent-[#00E5A8]"
                    />
                    <span>Accidental guard</span>
                  </label>
                </div>
              </div>

              <label className="flex items-center gap-2 text-[11px] text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={smsAuthorized}
                  onChange={(e) => setSmsAuthorized(e.target.checked)}
                  className="accent-[#00E5A8]"
                />
                <span>Authorize automatic SMS emergency alerts to selected contacts</span>
              </label>

              <button
                type="submit"
                disabled={savingConfig || !isOnline}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#141F32] border border-[#00E5A8]/40 text-[#00E5A8] text-xs font-semibold hover:bg-[#00E5A8]/10 cursor-pointer disabled:opacity-40"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingConfig ? 'Saving...' : 'Save Safety Configuration'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* B. Location Card + C. Emergency Contacts & Calling Workflow */}
        <div className="space-y-6">
          {/* B. Location Card */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FFB020]" /> B. Location Status
              </h2>
              <button
                type="button"
                onClick={refreshLocationAndPolice}
                className="text-xs text-[#00B8FF] hover:underline cursor-pointer"
              >
                Refresh GPS
              </button>
            </div>

            {displayLocation?.latitude ? (
              <div className="text-xs space-y-1.5">
                <p className="font-mono text-[#F8FAFC]">
                  {displayLocation.latitude.toFixed(5)}, {displayLocation.longitude.toFixed(5)}
                </p>
                <p className="text-[#94A3B8]">
                  Accuracy: ±{displayLocation.locationAccuracy ?? displayLocation.accuracy ?? '?'} m
                </p>
                <a
                  href={displayLocation.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#00B8FF] hover:underline"
                >
                  Open Google Maps Link →
                </a>
              </div>
            ) : (
              <p className="text-xs text-[#94A3B8]">
                GPS not yet acquired. Tap Refresh GPS or visit Live Location Sharing.
              </p>
            )}
          </div>

          {/* C. Emergency Contacts & Calling Workflow Card */}
          <div className="glass-card rounded-2xl p-5 space-y-3.5 border border-[#00E5A8]/25">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Users className="w-4 h-4 text-[#00E5A8]" /> C. Emergency Calling ({contacts.length}/5)
              </h2>
              <Link to="/emergency-contacts" className="text-xs text-[#00B8FF] hover:underline">
                Manage
              </Link>
            </div>

            {contacts.length > 0 ? (
              <>
                <div>
                  <label className="block text-[11px] text-[#94A3B8] mb-1">
                    Preferred Contact to Call
                  </label>
                  <select
                    value={preferredCallContactId}
                    onChange={(e) => setPreferredCallContactId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#080D19] border border-white/10 text-xs"
                  >
                    {contacts.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.isPrimary ? '★ ' : ''}{c.name} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>

                {preferredCallContact && (
                  <button
                    type="button"
                    onClick={() => initiatePhoneCall(preferredCallContact.name, preferredCallContact.phone)}
                    className="w-full py-3 rounded-xl bg-[#00E5A8] text-[#080D19] font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,229,168,0.3)] cursor-pointer"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>CALL NOW — {preferredCallContact.name}</span>
                  </button>
                )}

                <div className="space-y-1 pt-1">
                  <p className="text-[11px] text-[#94A3B8]">Alert Recipients (Select contacts for SOS):</p>
                  <div className="flex flex-wrap gap-1.5">
                    {contacts.map((c) => (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => toggleContactSelection(c._id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] border cursor-pointer ${
                          selectedContactIds.includes(c._id)
                            ? 'bg-[#00E5A8]/15 border-[#00E5A8] text-[#00E5A8]'
                            : 'bg-[#080D19] border-white/10 text-[#94A3B8]'
                        }`}
                      >
                        {c.name} {c.isVerified ? '✓' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#94A3B8]">No trusted contacts saved yet.</p>
            )}

            {/* Intentional 112 National Emergency Safeguard */}
            <div className="pt-2 border-t border-white/10">
              {!confirm112 ? (
                <button
                  type="button"
                  onClick={() => setConfirm112(true)}
                  className="w-full py-2.5 rounded-xl bg-[#FF4757]/15 border border-[#FF4757]/40 text-[#FF4757] text-xs font-bold cursor-pointer"
                >
                  National Emergency (India 112)
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-[#FF4757]/15 border border-[#FF4757] space-y-2 text-xs">
                  <p className="font-semibold text-[#FF4757]">
                    Confirm intentional call to India Emergency Response (112)?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => initiatePhoneCall('National Emergency 112', '112')}
                      className="flex-1 py-1.5 rounded-lg bg-[#FF4757] text-white font-bold cursor-pointer"
                    >
                      Dial 112 Now
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirm112(false)}
                      className="px-3 py-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* D. Alert Delivery Card & E. Nearby Assistance Card */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* D. Alert Delivery Card */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#00B8FF]" /> D. Alert Delivery Status
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleSafeTestSms(true)}
                disabled={!isOnline}
                className="px-3 py-1.5 rounded-xl bg-[#00B8FF]/15 text-[#00B8FF] text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                Safe Test SMS
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#080D19] border border-white/10">
              <p className="text-[#94A3B8]">SMS Gateway</p>
              <p className="font-semibold text-[#F8FAFC] mt-0.5">
                {smsProvider.configured ? `Configured (${smsProvider.provider})` : 'Not Configured'} •{' '}
                {smsAuthorized ? 'Authorized' : 'Needs Auth'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#080D19] border border-white/10">
              <p className="text-[#94A3B8]">Live Location Sync</p>
              <p className="font-semibold text-[#00E5A8] mt-0.5">
                {locationShareStatus?.isSharing ? 'Active' : 'Standby'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#080D19] border border-white/10 col-span-2">
              <p className="text-[#94A3B8]">Calling Workflow Status</p>
              <p className="font-semibold text-[#CBD5E1] mt-0.5">{callStatusNote}</p>
            </div>
          </div>

          {testSmsFeedback && (
            <div className="p-3.5 rounded-xl bg-[#101827] border border-[#00B8FF]/35 text-xs space-y-2">
              {testSmsFeedback.error ? (
                <p className="text-[#FF4757]">{testSmsFeedback.error}</p>
              ) : (
                <>
                  <p className="font-semibold text-[#00B8FF]">
                    Safe Test SMS Result: {testSmsFeedback.result?.status}
                  </p>
                  <p className="text-[#94A3B8]">{testSmsFeedback.result?.detail}</p>
                  <pre className="p-2.5 rounded-lg bg-[#080D19] text-[11px] whitespace-pre-wrap text-[#CBD5E1] font-sans">
                    {testSmsFeedback.previewMessage}
                  </pre>
                </>
              )}
            </div>
          )}

          {activeEvent && (
            <div className="p-4 rounded-xl bg-[#080D19]/80 border border-white/10 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#FF4757]">Latest SOS: {activeEvent.alertStatus}</span>
                {activeEvent.alertStatus === 'Cancelled' && (
                  <button
                    type="button"
                    onClick={() => handleSendSafeUpdate(activeEvent._id)}
                    className="px-3 py-1 rounded-lg bg-[#00E5A8]/15 text-[#00E5A8] font-semibold cursor-pointer"
                  >
                    Send Safe Update Notification
                  </button>
                )}
              </div>

              {safeUpdateFeedback && <p className="text-[#00E5A8]">{safeUpdateFeedback}</p>}

              {activeEvent.deliveryResults?.map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-2 text-[#CBD5E1]">
                  <span>
                    {r.contactName} ({r.channel.toUpperCase()})
                  </span>
                  <span className="flex items-center gap-1 font-semibold">
                    {r.status === 'Sent' || r.status === 'Queued' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00E5A8]" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-[#94A3B8]" />
                    )}
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* E. Nearby Assistance Card */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#00E5A8]" /> E. Nearby Assistance
            </h2>
            <Link to="/nearby-police" className="text-xs text-[#00B8FF] hover:underline">
              Full Police Finder →
            </Link>
          </div>

          {(user?.preferredPoliceStation?.name || offlineCache.preferredPoliceStation?.name) && (
            <div className="p-3.5 rounded-xl bg-[#00E5A8]/10 border border-[#00E5A8]/30 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#00E5A8] font-bold">
                  Preferred Police Destination
                </p>
                <p className="font-semibold text-[#F8FAFC]">
                  {user?.preferredPoliceStation?.name || offlineCache.preferredPoliceStation?.name}
                </p>
              </div>
              {(user?.preferredPoliceStation?.mapsUrl || offlineCache.preferredPoliceStation?.mapsUrl) && (
                <a
                  href={user?.preferredPoliceStation?.mapsUrl || offlineCache.preferredPoliceStation?.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00E5A8] text-[#080D19] font-bold"
                >
                  <Navigation className="w-3.5 h-3.5" /> Navigate
                </a>
              )}
            </div>
          )}

          {nearestPolice.length > 0 ? (
            <div className="space-y-2">
              {nearestPolice.map((st) => (
                <div
                  key={st.placeId}
                  className="p-3 rounded-xl bg-[#080D19]/75 border border-white/10 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{st.name}</p>
                    <p className="text-[#94A3B8] truncate">{st.distanceKm} km • {st.address}</p>
                  </div>
                  <a
                    href={st.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-[#00B8FF]/15 text-[#00B8FF] font-semibold shrink-0"
                  >
                    Map
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#080D19]/60 border border-white/10 text-xs text-[#94A3B8]">
              Tap &ldquo;Refresh GPS&rdquo; in the Location card or open Nearby Police Stations to view verified stations near you.
            </div>
          )}
        </div>
      </div>

      {/* KAVACH SAFETY AI Embedded Panel */}
      <KavachSafetyAI onImmediateSOS={() => dispatchSOSNow({ activationType: 'manual' })} />

      {/* F. Emergency History */}
      <div className="glass-card rounded-2xl p-6">
        <h2 className="text-base font-bold flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-[#00E5A8]" /> F. Emergency Event History
        </h2>
        {history.length === 0 ? (
          <p className="text-sm text-[#94A3B8]">No SOS events recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {history.map((evt) => (
              <div
                key={evt._id}
                className="p-3.5 rounded-xl bg-[#080D19]/70 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded bg-[#FF4757]/15 text-[#FF4757] font-semibold uppercase">
                    {evt.activationType}
                  </span>
                  <span className="font-medium text-[#F8FAFC]">{evt.alertStatus}</span>
                  {evt.callInitiatedTo && (
                    <span className="text-[#00E5A8]">Called: {evt.callInitiatedTo}</span>
                  )}
                  {evt.googleMapsUrl && (
                    <a
                      href={evt.googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#00B8FF] hover:underline"
                    >
                      Location Link
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {evt.alertStatus === 'Cancelled' && !evt.safeUpdateSentAt && (
                    <button
                      type="button"
                      onClick={() => handleSendSafeUpdate(evt._id)}
                      className="text-[#00E5A8] underline cursor-pointer"
                    >
                      Send Safe Update
                    </button>
                  )}
                  <span className="font-mono text-[#64748B]">
                    {new Date(evt.activatedAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

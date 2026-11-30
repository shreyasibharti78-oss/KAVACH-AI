import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings,
  User,
  Lock,
  Mic,
  MapPin,
  Shield,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    name: !user?.name || user.name === 'Demo Verifier' ? 'KAVACH Guardian' : user.name,
    email: user?.email || '',
    profileImage: user?.profileImage || '',
  });

  const [prefs, setPrefs] = useState({
    emailAlerts: user?.preferences?.emailAlerts ?? true,
    smsAlertsAuthorized: user?.preferences?.smsAlertsAuthorized ?? false,
    pushAlerts: user?.preferences?.pushAlerts ?? false,
    soundAlerts: user?.preferences?.soundAlerts ?? true,
    micConsent: user?.preferences?.micConsent ?? false,
    locationConsent: user?.preferences?.locationConsent ?? false,
    demoMode: user?.preferences?.demoMode ?? false,
    shareAnalytics: user?.preferences?.shareAnalytics ?? false,
  });

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [micBrowserState, setMicBrowserState] = useState('Unknown');
  const [geoBrowserState, setGeoBrowserState] = useState('Unknown');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (navigator.permissions?.query) {
      navigator.permissions.query({ name: 'microphone' }).then((r) => setMicBrowserState(r.state)).catch(() => null);
      navigator.permissions.query({ name: 'geolocation' }).then((r) => setGeoBrowserState(r.state)).catch(() => null);
    }
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await updateProfile({ ...profileForm, preferences: prefs });
      setFeedback({ type: 'success', text: 'Profile and preferences saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Save failed.' });
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await api.put('/auth/password', pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      setFeedback({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Password update failed.' });
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your KAVACH account? This cannot be undone.'
    );
    if (!confirmed) return;
    await api.delete('/auth/account');
    logout();
    navigate('/');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#00E5A8]" />
          <span>Profile, Privacy & Settings</span>
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Manage your identity profile, credentials, device permissions, and privacy controls.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs border flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#00E5A8]/10 border-[#00E5A8]/35 text-[#00E5A8]'
              : 'bg-[#FF4757]/10 border-[#FF4757]/35 text-[#FF4757]'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Personal Info & Preferences */}
        <form onSubmit={saveProfile} className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <User className="w-4 h-4 text-[#00E5A8]" /> Personal Information & Preferences
          </h2>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Profile Picture URL (Optional)</label>
            <input
              type="url"
              value={profileForm.profileImage}
              onChange={(e) => setProfileForm({ ...profileForm, profileImage: e.target.value })}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>

          <div className="pt-2 space-y-2.5 border-t border-white/10 text-xs">
            <p className="text-[#94A3B8] uppercase tracking-wider text-[11px]">Notification & Mode Controls</p>
            {[
              { key: 'emailAlerts', label: 'Enable Nodemailer Email Emergency Alerts (when SMTP configured)' },
              { key: 'smsAlertsAuthorized', label: 'Authorize Automatic Emergency SMS Gateway Alerts (Twilio / Fast2SMS)' },
              { key: 'soundAlerts', label: 'Play HTML5 Audio Tone on SOS Activation' },
              { key: 'pushAlerts', label: 'Enable Web Push Notifications (where supported)' },
              { key: 'demoMode', label: 'Enable Clearly-Labeled KAVACH Preview (Sample Data)' },
            ].map((opt) => (
              <label key={opt.key} className="flex items-center gap-2.5 cursor-pointer text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[opt.key])}
                  onChange={(e) => setPrefs({ ...prefs, [opt.key]: e.target.checked })}
                  className="accent-[#00E5A8] w-4 h-4"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold text-sm cursor-pointer"
          >
            Save Profile & Settings
          </button>
        </form>

        {/* Security, Device Permissions & Password */}
        <div className="space-y-6">
          <form onSubmit={savePassword} className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#00B8FF]" /> Change Password
            </h2>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Current Password</label>
              <input
                type="password"
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">New Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#141F32] border border-[#00B8FF]/40 text-[#00B8FF] text-xs font-semibold cursor-pointer"
            >
              Update Password
            </button>
          </form>

          {/* Browser Device Permissions */}
          <div className="glass-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-semibold">Browser Device Permissions</h2>
            <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-[#080D19] border border-white/10">
              <span className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-[#FF4757]" /> Microphone Access
              </span>
              <span className="font-mono text-[#00E5A8] uppercase">{micBrowserState}</span>
            </div>
            <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-[#080D19] border border-white/10">
              <span className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FFB020]" /> Geolocation Access
              </span>
              <span className="font-mono text-[#00B8FF] uppercase">{geoBrowserState}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy Transparency Dashboard */}
      <div className="glass-card rounded-2xl p-6 space-y-3 border border-[#00B8FF]/25">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#00E5A8]" /> Privacy Dashboard — What KAVACH Stores & How It Is Used
        </h2>
        <div className="grid sm:grid-cols-3 gap-4 text-xs text-[#CBD5E1]">
          <div className="p-3.5 rounded-xl bg-[#080D19]/70 border border-white/5">
            <p className="font-semibold text-[#00E5A8] mb-1">Image Fingerprints</p>
            <p className="text-[#94A3B8]">
              Uploaded photographs store URL references, 64-bit dHash signatures, and normalized vectors solely to compute similarity matches you initiate.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#080D19]/70 border border-white/5">
            <p className="font-semibold text-[#00B8FF] mb-1">Voice & GPS Telemetry</p>
            <p className="text-[#94A3B8]">
              Speech recognition runs locally in your browser only while listening is enabled. GPS coordinates are stored only when you activate SOS or live sharing.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#080D19]/70 border border-white/5">
            <p className="font-semibold text-[#FFB020] mb-1">Contacts & Logs</p>
            <p className="text-[#94A3B8]">
              Emergency contact details are used strictly to dispatch your SOS alerts. Activity logs provide an audit trail you control.
            </p>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass-card rounded-2xl p-6 border border-[#FF4757]/35 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[#FF4757]">Delete Account</h3>
          <p className="text-xs text-[#94A3B8]">
            Permanently remove your KAVACH user account and stop all active sessions.
          </p>
        </div>
        <button
          onClick={handleDeleteAccount}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF4757]/15 text-[#FF4757] hover:bg-[#FF4757]/25 text-xs font-semibold cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete Account</span>
        </button>
      </div>
    </div>
  );
}

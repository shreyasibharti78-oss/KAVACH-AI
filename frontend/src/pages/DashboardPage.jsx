import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  ScanSearch,
  AlertTriangle,
  FileCheck2,
  Bell,
  Mic,
  Users,
  MapPin,
  Plus,
  Activity,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import api, { resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

function CircularScore({ score = 0 }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="10"
        />
        <motion.circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="url(#scoreGradient)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
        />
        <defs>
          <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00E5A8" />
            <stop offset="100%" stopColor="#00B8FF" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <span className="text-3xl font-bold text-[#F8FAFC] font-mono">{score}</span>
        <span className="block text-[11px] text-[#00E5A8] font-medium uppercase tracking-wider">
          / 100
        </span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/overview');
      setData(res.data.data);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview, user?.preferences?.demoMode]);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-[#94A3B8]">
        <div className="w-10 h-10 rounded-full border-2 border-[#00E5A8]/30 border-t-[#00E5A8] animate-spin" />
        <span className="text-sm">Loading security telemetry...</span>
      </div>
    );
  }

  const stats = data?.stats || {};
  const safety = data?.safetyStatus || {};
  const integrations = data?.integrations || {};

  const statCards = [
    { label: 'Protected Images', value: stats.protectedImages ?? 0, icon: ShieldCheck, color: 'text-[#00E5A8]' },
    { label: 'Images Scanned', value: stats.imagesScanned ?? 0, icon: ScanSearch, color: 'text-[#00B8FF]' },
    { label: 'Potential Matches', value: stats.potentialMatches ?? 0, icon: AlertTriangle, color: 'text-[#FFB020]' },
    { label: 'Active Permissions', value: stats.activePermissions ?? 0, icon: FileCheck2, color: 'text-[#00E5A8]' },
    { label: 'Security Alerts', value: stats.securityAlerts ?? 0, icon: Bell, color: 'text-[#FF4757]' },
  ];

  // Chart data derived honestly from real database counts
  const chartData = [
    { name: 'Protected', count: stats.protectedImages ?? 0 },
    { name: 'Scanned', count: stats.imagesScanned ?? 0 },
    { name: 'Matches', count: stats.potentialMatches ?? 0 },
    { name: 'Consents', count: stats.activePermissions ?? 0 },
    { name: 'Contacts', count: stats.emergencyContacts ?? 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-card rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#94A3B8] leading-snug">{s.label}</span>
                <Icon className={`w-4 h-4 shrink-0 ${s.color}`} />
              </div>
              <p className="text-2xl sm:text-3xl font-bold font-mono mt-2 text-[#F8FAFC]">{s.value}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <Link
          to="/image-scanner"
          className="glass-card rounded-xl p-4 flex items-center gap-3.5 hover:border-[#00E5A8]/50 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-[#00E5A8]/15 flex items-center justify-center text-[#00E5A8] shrink-0">
            <ScanSearch className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F8FAFC]">Scan New Image</p>
            <p className="text-xs text-[#94A3B8]">Compute pHash &amp; match</p>
          </div>
        </Link>

        <Link
          to="/consent-manager"
          className="glass-card rounded-xl p-4 flex items-center gap-3.5 hover:border-[#00B8FF]/50 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-[#00B8FF]/15 flex items-center justify-center text-[#00B8FF] shrink-0">
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F8FAFC]">Manage Permissions</p>
            <p className="text-xs text-[#94A3B8]">Approve or revoke</p>
          </div>
        </Link>

        <Link
          to="/voice-sos"
          className="glass-card rounded-xl p-4 flex items-center gap-3.5 border border-[#FF4757]/35 hover:border-[#FF4757] transition"
        >
          <div className="w-10 h-10 rounded-xl bg-[#FF4757]/15 flex items-center justify-center text-[#FF4757] shrink-0">
            <Mic className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#FF4757]">Activate SOS</p>
            <p className="text-xs text-[#94A3B8]">Voice or manual alert</p>
          </div>
        </Link>

        <Link
          to="/emergency-contacts"
          className="glass-card rounded-xl p-4 flex items-center justify-between gap-3 border border-[#FFB020]/25 hover:border-[#00E5A8]/55 transition"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FFB020]/15 flex items-center justify-center text-[#FFB020] shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F8FAFC]">Emergency Contacts</p>
              <p className="text-xs text-[#94A3B8]">
                <span className="font-mono text-[#00E5A8] font-semibold">
                  {safety.contactsCount ?? 0}/5
                </span>{' '}
                configured
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00E5A8]/15 text-[#00E5A8] text-xs font-semibold shrink-0">
            <Plus className="w-3.5 h-3.5" /> Add
          </span>
        </Link>
      </div>

      {/* Main Grid: Score + Overview Chart + Emergency Safety Status */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* A. Digital Identity Security Score */}
        <div className="glass-card-glow rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold">Digital Identity Security Score</h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              Calculated from active image fingerprints, scans, contacts, and alert settings.
            </p>
          </div>

          <div className="my-6">
            <CircularScore score={data?.securityScore ?? 35} />
          </div>

          <div className="space-y-2 text-xs text-[#CBD5E1]">
            <div className="flex justify-between">
              <span>Vault Indexing</span>
              <span className="text-[#00E5A8]">{stats.protectedImages > 0 ? 'Active' : 'Upload an image'}</span>
            </div>
            <div className="flex justify-between">
              <span>Trusted Circle</span>
              <span className="text-[#00B8FF]">{safety.contactsCount ?? 0} / 5 Contacts</span>
            </div>
          </div>
        </div>

        {/* C. Image Protection Overview */}
        <div className="glass-card rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Protection Telemetry</h2>
              <p className="text-xs text-[#94A3B8]">Live database distribution</p>
            </div>
            <Link to="/identity-protection" className="text-xs text-[#00E5A8] hover:underline">
              Open Vault →
            </Link>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="kavachChart" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00E5A8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00E5A8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    borderColor: 'rgba(0,229,168,0.3)',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#00E5A8"
                  strokeWidth={2}
                  fill="url(#kavachChart)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Recent Protected Thumbnails */}
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="text-xs text-[#94A3B8] mb-2">Recently Protected Assets</p>
            {data?.recentImages?.length ? (
              <div className="grid grid-cols-4 gap-2">
                {data.recentImages.map((img) => (
                  <div
                    key={img._id}
                    className="relative aspect-square rounded-lg overflow-hidden border border-white/10 bg-[#080D19]"
                  >
                    <img
                      src={resolveMediaUrl(img.imageUrl)}
                      alt={img.title}
                      className="w-full h-full object-cover"
                    />
                    {img.isDemo && (
                      <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-[#FFB020] text-[#080D19] text-[9px] font-bold">
                        SAMPLE
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">No images uploaded yet.</p>
            )}
          </div>
        </div>

        {/* D. Emergency Safety Status */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Emergency Safety Status</h2>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#00E5A8]/15 text-[#00E5A8]">
              SOS Ready
            </span>
          </div>

          <div className="space-y-3 text-sm">
            <div className="p-3 rounded-xl bg-[#080D19]/70 border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Mic className="w-4 h-4 text-[#FF4757]" />
                <div>
                  <p className="text-xs text-[#94A3B8]">Voice Trigger Phrase</p>
                  <p className="text-xs font-mono font-semibold text-[#F8FAFC]">
                    "{safety.voicePhrase || 'KAVACH HELP ME'}"
                  </p>
                </div>
              </div>
              <Link to="/voice-sos" className="text-xs text-[#00B8FF] hover:underline">
                Configure
              </Link>
            </div>

            <div className="p-3 rounded-xl bg-[#080D19]/70 border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-[#00E5A8]" />
                <div>
                  <p className="text-xs text-[#94A3B8]">Emergency Contacts</p>
                  <p className="text-xs font-semibold">
                    {safety.contactsCount > 0
                      ? `${safety.contactsCount} trusted contact(s) ready`
                      : 'None configured'}
                  </p>
                </div>
              </div>
              <Link to="/emergency-contacts" className="text-xs text-[#00B8FF] hover:underline">
                Manage
              </Link>
            </div>

            <div className="p-3 rounded-xl bg-[#080D19]/70 border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#FFB020]" />
                <div>
                  <p className="text-xs text-[#94A3B8]">Location Sharing</p>
                  <p className="text-xs font-semibold">
                    {safety.liveLocationSharing ? 'Live Sharing Active' : 'Standby (Opt-In)'}
                  </p>
                </div>
              </div>
              <Link to="/live-location" className="text-xs text-[#00B8FF] hover:underline">
                Open Map
              </Link>
            </div>
          </div>

          <div className="pt-2 border-t border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-[#94A3B8] mb-2">
              External Service Status
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { label: 'Gemini AI', ok: integrations.gemini },
                { label: 'Cloudinary', ok: integrations.cloudinary },
                { label: 'SMTP Email', ok: integrations.email },
                { label: 'SMS Gateway', ok: integrations.sms },
              ].map((svc) => (
                <div key={svc.label} className="flex items-center gap-1.5 text-[#CBD5E1]">
                  {svc.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00E5A8]" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-[#64748B]" />
                  )}
                  <span>{svc.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* B. Recent Security Activity */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#00E5A8]" />
            <h2 className="text-base font-semibold">Recent Security Activity</h2>
          </div>
          <Link to="/security-logs" className="text-xs text-[#00B8FF] hover:underline">
            View Full Audit Logs →
          </Link>
        </div>

        {data?.recentActivities?.length ? (
          <div className="divide-y divide-white/5">
            {data.recentActivities.map((act) => (
              <div key={act._id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                      act.status === 'Alert'
                        ? 'bg-[#FF4757]/15 text-[#FF4757]'
                        : act.status === 'Warning'
                        ? 'bg-[#FFB020]/15 text-[#FFB020]'
                        : 'bg-[#00E5A8]/15 text-[#00E5A8]'
                    }`}
                  >
                    {act.action}
                  </span>
                  <span className="text-[#CBD5E1] text-xs sm:text-sm">{act.description}</span>
                </div>
                <span className="text-xs text-[#64748B] font-mono">
                  {new Date(act.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#94A3B8]">
            No activity recorded yet. Upload an image or configure your emergency contacts to get started.
          </p>
        )}
      </div>
    </div>
  );
}

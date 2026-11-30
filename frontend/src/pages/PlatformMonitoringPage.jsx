import { useState, useEffect, useCallback } from 'react';
import {
  Globe2,
  Plus,
  RefreshCw,
  Pause,
  Play,
  Trash2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const PLATFORMS = [
  'Instagram',
  'Facebook',
  'X',
  'Public websites',
  'Other supported sources',
];

export default function PlatformMonitoringPage() {
  const { user } = useAuth();
  const [sources, setSources] = useState([]);
  const [images, setImages] = useState([]);
  const [capabilities, setCapabilities] = useState({});
  const [form, setForm] = useState({
    platform: 'Public websites',
    sourceName: '',
    sourceUrl: '',
    imageId: '',
  });
  const [message, setMessage] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [mRes, iRes] = await Promise.all([api.get('/monitoring'), api.get('/images')]);
      setSources(mRes.data.data.sources || []);
      setCapabilities(mRes.data.data.capabilities || {});
      setImages(iRes.data.data.images || []);
    } catch {
      // handled
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, user?.preferences?.demoMode]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setMessage(null);
    try {
      await api.post('/monitoring', form);
      setForm({ platform: 'Public websites', sourceName: '', sourceUrl: '', imageId: '' });
      setMessage({ type: 'success', text: 'Monitoring source registered.' });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to add source.' });
    }
  };

  const handleCheck = async (id) => {
    setMessage(null);
    try {
      await api.post(`/monitoring/${id}/check`);
      setMessage({ type: 'success', text: 'Monitoring check completed.' });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Check unavailable.' });
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.patch(`/monitoring/${id}/toggle`);
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Unable to update status.' });
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/monitoring/${id}`);
    setSources((prev) => prev.filter((s) => s._id !== id));
  };

  const statusPill = (status) => {
    const map = {
      Active: 'bg-[#00E5A8]/15 text-[#00E5A8]',
      Paused: 'bg-[#94A3B8]/15 text-[#94A3B8]',
      Pending: 'bg-[#FFB020]/15 text-[#FFB020]',
      Error: 'bg-[#FF4757]/15 text-[#FF4757]',
    };
    return map[status] || map.Pending;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Globe2 className="w-6 h-6 text-[#00B8FF]" />
          <span>Platform Monitoring</span>
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Manage authorized public URL monitors and inspect external platform API availability.
        </p>
      </div>

      {/* Platform Capability Matrix */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {PLATFORMS.map((p) => {
          const cap = capabilities[p];
          const available = cap?.available;
          return (
            <div key={p} className="glass-card rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#F8FAFC]">{p}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    available
                      ? 'bg-[#00E5A8]/15 text-[#00E5A8]'
                      : 'bg-[#FFB020]/15 text-[#FFB020]'
                  }`}
                >
                  {available ? 'Supported' : 'Coming Soon'}
                </span>
              </div>
              <p className="text-[11px] text-[#94A3B8] mt-1.5 leading-snug">
                {available ? 'Authorized URL checks active' : 'Integration Coming Soon'}
              </p>
            </div>
          );
        })}
      </div>

      {/* Add Monitoring Source */}
      <form onSubmit={handleAdd} className="glass-card-glow rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#00E5A8]" /> Add Monitoring Source
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Platform Category</label>
            <select
              value={form.platform}
              onChange={(e) => setForm({ ...form, platform: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Source Label</label>
            <input
              type="text"
              required
              value={form.sourceName}
              onChange={(e) => setForm({ ...form, sourceName: e.target.value })}
              placeholder="e.g., Portfolio CDN Watch"
              className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Source URL (Optional)</label>
            <input
              type="url"
              value={form.sourceUrl}
              onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
              placeholder="https://example.com"
              className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Image Reference</label>
            <select
              value={form.imageId}
              onChange={(e) => setForm({ ...form, imageId: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            >
              <option value="">All Protected Images</option>
              {images.map((img) => (
                <option key={img._id} value={img._id}>
                  {img.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold text-sm cursor-pointer"
        >
          Add Source
        </button>

        {message && (
          <div
            className={`p-3 rounded-xl text-xs border flex items-center gap-2 ${
              message.type === 'success'
                ? 'bg-[#00E5A8]/10 border-[#00E5A8]/30 text-[#00E5A8]'
                : 'bg-[#FFB020]/10 border-[#FFB020]/30 text-[#FFB020]'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{message.text}</span>
          </div>
        )}
      </form>

      {/* Sources & Activity Timeline */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Configured Sources ({sources.length})</h2>
        {sources.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
            No monitoring sources configured yet. Add a public website or authorized source above.
          </div>
        ) : (
          sources.map((src) => (
            <div key={src._id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold">{src.sourceName}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusPill(src.status)}`}>
                      {src.status}
                    </span>
                    {!src.integrationAvailable && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FFB020]/15 text-[#FFB020]">
                        Integration Coming Soon
                      </span>
                    )}
                    {src.isDemo && (
                      <span className="px-2 py-0.5 rounded bg-[#FFB020]/20 text-[#FFB020] text-[10px] font-bold">
                        SAMPLE DATA
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    Platform: {src.platform} {src.sourceUrl ? `• ${src.sourceUrl}` : ''}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">{src.integrationNote}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCheck(src._id)}
                    className="p-2 rounded-xl bg-[#00B8FF]/15 text-[#00B8FF] hover:bg-[#00B8FF]/25 cursor-pointer"
                    title="Run check"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleToggle(src._id)}
                    className="p-2 rounded-xl bg-white/10 text-[#CBD5E1] hover:bg-white/20 cursor-pointer"
                    title={src.status === 'Active' ? 'Pause' : 'Resume'}
                  >
                    {src.status === 'Active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleDelete(src._id)}
                    className="p-2 rounded-xl bg-[#FF4757]/10 text-[#FF4757] hover:bg-[#FF4757]/20 cursor-pointer"
                    title="Delete source"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-[#94A3B8] font-mono">
                <span>
                  Last Scan: {src.lastScanAt ? new Date(src.lastScanAt).toLocaleString() : 'Awaiting Integration'}
                </span>
                <span>Matches: {src.matchesCount}</span>
                <span>Alerts: {src.alertsCount}</span>
              </div>

              {src.timeline?.length > 0 && (
                <div className="bg-[#080D19]/60 rounded-xl p-3 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Monitoring Activity Timeline
                  </p>
                  {src.timeline.slice(0, 4).map((t, idx) => (
                    <div key={idx} className="text-xs flex justify-between gap-2 text-[#CBD5E1]">
                      <span>{t.event}</span>
                      <span className="text-[#64748B] font-mono shrink-0">
                        {new Date(t.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

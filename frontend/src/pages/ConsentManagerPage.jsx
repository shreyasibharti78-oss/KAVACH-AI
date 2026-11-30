import { useState, useEffect, useCallback } from 'react';
import {
  FileCheck2,
  Check,
  X,
  RotateCcw,
  Plus,
  Flag,
  Info,
  Clock,
} from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ConsentManagerPage() {
  const { user } = useAuth();
  const [consents, setConsents] = useState([]);
  const [images, setImages] = useState([]);
  const [filterStatus, setFilterStatus] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    imageId: '',
    requestingOrganization: '',
    platform: '',
    purpose: '',
    expirationDate: '',
  });
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [cRes, iRes] = await Promise.all([api.get('/consent'), api.get('/images')]);
      setConsents(cRes.data.data.consents || []);
      const imgs = iRes.data.data.images || [];
      setImages(imgs);
      if (imgs.length > 0 && !form.imageId) {
        setForm((prev) => ({ ...prev, imageId: imgs[0]._id }));
      }
    } catch {
      // handled
    }
  }, [form.imageId]);

  useEffect(() => {
    loadData();
  }, [loadData, user?.preferences?.demoMode]);

  const handleAction = async (id, action) => {
    setFeedback('');
    try {
      await api.patch(`/consent/${id}/${action}`);
      setFeedback(`Permission ${action}d in KAVACH consent ledger.`);
      loadData();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleTakedown = async (id) => {
    const url = window.prompt('Optional: Enter external page URL where the revoked image appears (leave blank if unknown):');
    if (url === null) return;
    try {
      await api.post(`/consent/${id}/takedown`, { referenceUrl: url });
      setFeedback('Formal takedown request workflow logged in KAVACH.');
      loadData();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Takedown request failed.');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/consent', form);
      setShowForm(false);
      setForm({ imageId: images[0]?._id || '', requestingOrganization: '', platform: '', purpose: '', expirationDate: '' });
      setFeedback('New consent request logged.');
      loadData();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not create consent record.');
    }
  };

  const statusBadge = (status) => {
    const map = {
      Pending: 'bg-[#FFB020]/15 text-[#FFB020] border-[#FFB020]/40',
      Approved: 'bg-[#00E5A8]/15 text-[#00E5A8] border-[#00E5A8]/40',
      Rejected: 'bg-[#94A3B8]/15 text-[#94A3B8] border-white/20',
      Revoked: 'bg-[#FF4757]/15 text-[#FF4757] border-[#FF4757]/40',
      Expired: 'bg-[#64748B]/20 text-[#94A3B8] border-white/10',
    };
    return map[status] || map.Pending;
  };

  const filtered = filterStatus === 'All' ? consents : consents.filter((c) => c.status === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileCheck2 className="w-6 h-6 text-[#00E5A8]" />
            <span>Consent Management</span>
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Approve, reject, or revoke photograph usage permissions and track takedown requests.
          </p>
        </div>

        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Record Permission Request</span>
        </button>
      </div>

      {/* Important Policy Note */}
      <div className="p-4 rounded-2xl bg-[#FFB020]/10 border border-[#FFB020]/30 flex items-start gap-3 text-xs text-[#FDE68A]">
        <Info className="w-4 h-4 text-[#FFB020] shrink-0 mt-0.5" />
        <p>
          Revoking a permission in KAVACH immediately updates your consent ledger and alerts affected records, but <strong>does not automatically delete images hosted on external websites</strong>. Use the separate <strong>Request Takedown</strong> action to initiate a takedown workflow.
        </p>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#00E5A8]/10 border border-[#00E5A8]/30 text-xs text-[#00E5A8]">
          {feedback}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="glass-card-glow rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold">Log New Permission Request</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Protected Image</label>
              <select
                required
                value={form.imageId}
                onChange={(e) => setForm({ ...form, imageId: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
              >
                {images.length === 0 && <option value="">Upload an image first</option>}
                {images.map((img) => (
                  <option key={img._id} value={img._id}>
                    {img.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Requesting Organization</label>
              <input
                type="text"
                required
                value={form.requestingOrganization}
                onChange={(e) => setForm({ ...form, requestingOrganization: e.target.value })}
                placeholder="e.g., Summit Media Press"
                className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Platform / Channel</label>
              <input
                type="text"
                value={form.platform}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
                placeholder="e.g., Editorial Website"
                className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Expiration Date</label>
              <input
                type="date"
                value={form.expirationDate}
                onChange={(e) => setForm({ ...form, expirationDate: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Purpose of Usage</label>
            <input
              type="text"
              required
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              placeholder="e.g., Speaker profile badge for 2026 Tech Conference"
              className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!form.imageId}
              className="px-5 py-2 rounded-xl bg-[#00E5A8] text-[#080D19] text-sm font-semibold cursor-pointer disabled:opacity-40"
            >
              Submit Request
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl bg-white/5 text-sm text-[#94A3B8] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Pending', 'Approved', 'Rejected', 'Revoked', 'Expired'].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              filterStatus === s
                ? 'bg-[#00E5A8]/15 border-[#00E5A8] text-[#00E5A8]'
                : 'bg-[#141F32] border-white/10 text-[#94A3B8] hover:text-white'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Consent Records */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
          No consent records match this filter. Record a permission request or toggle KAVACH Preview to inspect sample requests.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c) => (
            <div key={c._id} className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <img
                    src={resolveMediaUrl(c.imageId?.imageUrl)}
                    alt={c.imageId?.title || 'Image'}
                    className="w-14 h-14 rounded-xl object-cover border border-white/10 bg-[#080D19]"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold">{c.requestingOrganization}</h3>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge(c.status)}`}>
                        {c.status}
                      </span>
                      {c.isDemo && (
                        <span className="px-2 py-0.5 rounded bg-[#FFB020]/20 text-[#FFB020] text-[10px] font-bold">
                          SAMPLE DATA
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      Asset: <strong className="text-[#CBD5E1]">{c.imageId?.title || c.imageId?._id}</strong> • Platform: {c.platform}
                    </p>
                    <p className="text-xs text-[#CBD5E1] mt-1">{c.purpose}</p>
                  </div>
                </div>

                <div className="text-right text-xs text-[#94A3B8] space-y-0.5 font-mono">
                  <p>Requested: {new Date(c.createdAt).toLocaleDateString()}</p>
                  <p>Expires: {new Date(c.expirationDate).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                <div className="flex flex-wrap gap-2">
                  {c.status !== 'Approved' && (
                    <button
                      onClick={() => handleAction(c._id, 'approve')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#00E5A8]/15 text-[#00E5A8] hover:bg-[#00E5A8]/25 text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                  {c.status === 'Pending' && (
                    <button
                      onClick={() => handleAction(c._id, 'reject')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 text-[#CBD5E1] hover:bg-white/20 text-xs font-semibold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  )}
                  {c.status === 'Approved' && (
                    <button
                      onClick={() => handleAction(c._id, 'revoke')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FF4757]/15 text-[#FF4757] hover:bg-[#FF4757]/25 text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Revoke
                    </button>
                  )}
                  {(c.status === 'Revoked' || c.status === 'Rejected') && !c.takedownRequested && (
                    <button
                      onClick={() => handleTakedown(c._id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FFB020]/15 text-[#FFB020] hover:bg-[#FFB020]/25 text-xs font-semibold cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" /> Request Takedown
                    </button>
                  )}
                </div>

                {c.takedownRequested && (
                  <span className="text-xs text-[#FFB020] font-medium">
                    Takedown Status: {c.takedownStatus}
                  </span>
                )}
              </div>

              {/* History */}
              {c.history?.length > 0 && (
                <div className="bg-[#080D19]/60 rounded-xl p-3 space-y-1">
                  <p className="text-[11px] uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Permission History
                  </p>
                  {c.history.map((h, i) => (
                    <div key={i} className="text-xs text-[#94A3B8] flex justify-between gap-2">
                      <span>
                        <strong className="text-[#CBD5E1]">{h.action}:</strong> {h.note}
                      </span>
                      <span className="font-mono text-[11px] shrink-0">
                        {new Date(h.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { Users, Plus, Star, Trash2, Edit3, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';

export default function EmergencyContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    relationship: '',
    isPrimary: false,
  });
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadContacts = useCallback(async () => {
    try {
      const { data } = await api.get('/contacts');
      setContacts(data.data.contacts || []);
    } catch {
      // handled
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const resetForm = () => {
    setForm({ name: '', phone: '', email: '', relationship: '', isPrimary: false });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    try {
      if (editingId) {
        await api.put(`/contacts/${editingId}`, form);
        setFeedback({ type: 'success', text: 'Trusted contact updated.' });
      } else {
        await api.post('/contacts', form);
        setFeedback({ type: 'success', text: 'Trusted contact added.' });
      }
      resetForm();
      loadContacts();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Operation failed.' });
    }
  };

  const handleSetPrimary = async (id) => {
    await api.put(`/contacts/${id}`, { isPrimary: true });
    loadContacts();
  };

  const handleVerifyToggle = async (contact) => {
    await api.put(`/contacts/${contact._id}`, { isVerified: !contact.isVerified });
    loadContacts();
  };

  const handleDelete = async (id) => {
    await api.delete(`/contacts/${id}`);
    loadContacts();
  };

  const startEdit = (c) => {
    setEditingId(c._id);
    setForm({
      name: c.name,
      phone: c.phone,
      email: c.email,
      relationship: c.relationship,
      isPrimary: c.isPrimary,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-[#00E5A8]" />
            <span>Emergency Contacts ({contacts.length} / 5)</span>
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Add up to 5 trusted individuals to notify during SOS activations.
          </p>
        </div>
      </div>

      {/* Add / Edit Form */}
      <form onSubmit={handleSubmit} className="glass-card-glow rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#00E5A8]" />
          <span>{editingId ? 'Edit Trusted Contact' : 'Add Trusted Contact'}</span>
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Contact Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Aarav Sharma"
              className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Phone Number</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="aarav@example.com"
              className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Relationship</label>
            <input
              type="text"
              required
              value={form.relationship}
              onChange={(e) => setForm({ ...form, relationship: e.target.value })}
              placeholder="Sibling / Parent / Friend"
              className="w-full px-3 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
          <input
            type="checkbox"
            checked={form.isPrimary}
            onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
            className="accent-[#00E5A8] w-4 h-4"
          />
          <span>Set as Primary Emergency Contact</span>
        </label>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!editingId && contacts.length >= 5}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold text-sm disabled:opacity-40 cursor-pointer"
          >
            {editingId ? 'Save Changes' : 'Add Contact'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2.5 rounded-xl bg-white/10 text-sm cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs border flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[#00E5A8]/10 border-[#00E5A8]/35 text-[#00E5A8]'
                : 'bg-[#FF4757]/10 border-[#FF4757]/35 text-[#FF4757]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}
      </form>

      {/* Contact Cards */}
      {contacts.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
          No emergency contacts configured yet. Add up to 5 trusted contacts above.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {contacts.map((c) => (
            <div
              key={c._id}
              className={`glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 border ${
                c.isPrimary ? 'border-[#00E5A8]/45' : 'border-white/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold">{c.name}</h3>
                    {c.isPrimary && (
                      <span className="px-2 py-0.5 rounded-full bg-[#00E5A8]/15 text-[#00E5A8] text-[10px] font-semibold">
                        PRIMARY
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[#94A3B8]">{c.relationship}</span>
                </div>
                <p className="text-xs font-mono text-[#CBD5E1] mt-2">{c.phone}</p>
                <p className="text-xs text-[#94A3B8]">{c.email}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                <div className="flex gap-2">
                  {!c.isPrimary && (
                    <button
                      onClick={() => handleSetPrimary(c._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-[#00E5A8]/15 text-xs text-[#CBD5E1] hover:text-[#00E5A8] cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" /> Make Primary
                    </button>
                  )}
                  <button
                    onClick={() => handleVerifyToggle(c)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                      c.isVerified
                        ? 'bg-[#00E5A8]/15 text-[#00E5A8]'
                        : 'bg-[#FFB020]/15 text-[#FFB020]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {c.isVerified ? 'Verified' : 'Mark Verified'}
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <button
                    onClick={() => startEdit(c)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#00B8FF] cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(c._id)}
                    className="p-2 rounded-lg bg-[#FF4757]/10 hover:bg-[#FF4757]/20 text-[#FF4757] cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

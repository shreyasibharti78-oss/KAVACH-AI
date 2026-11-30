import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import KavachLogo from '../components/KavachLogo';
import ParticleBackground from '../components/ParticleBackground';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }

    setLoading(true);
    try {
      await register(form.name, form.email, form.password, form.confirmPassword);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D19] text-[#F8FAFC] flex items-center justify-center p-4 relative cyber-grid-bg">
      <ParticleBackground density={24} />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md glass-card-glow rounded-3xl p-7 sm:p-9"
      >
        <div className="flex justify-between items-center mb-6">
          <Link to="/">
            <KavachLogo size="md" />
          </Link>
          <Link to="/" className="text-xs text-[#94A3B8] hover:text-[#00E5A8]">
            ← Home
          </Link>
        </div>

        <h1 className="text-2xl font-bold">Create Your KAVACH Shield</h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Protect your digital identity and configure emergency contacts.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-[#FF4757]/12 border border-[#FF4757]/40 text-xs text-[#FF4757]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Priya Sharma"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="priya@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Confirm Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
          >
            <span>{loading ? 'Creating Account...' : 'Get Protected'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-xs text-[#94A3B8] mt-6">
          Already protected?{' '}
          <Link to="/login" className="text-[#00E5A8] font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

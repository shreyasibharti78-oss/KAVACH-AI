import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, ArrowRight, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import KavachLogo from '../components/KavachLogo';
import ParticleBackground from '../components/ParticleBackground';
import api from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot password UI
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to log in. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setResetMsg('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail });
      setResetMsg(data.message);
    } catch (err) {
      setResetMsg(err.response?.data?.message || 'Unable to process request.');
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
        <div className="flex justify-between items-center mb-7">
          <Link to="/">
            <KavachLogo size="md" />
          </Link>
          <Link to="/" className="text-xs text-[#94A3B8] hover:text-[#00E5A8]">
            ← Home
          </Link>
        </div>

        {!forgotOpen ? (
          <>
            <h1 className="text-2xl font-bold">Sign in to KAVACH</h1>
            <p className="text-sm text-[#94A3B8] mt-1">
              Access your Digital Identity Vault & Voice SOS Console.
            </p>

            {error && (
              <div className="mt-4 p-3 rounded-xl bg-[#FF4757]/12 border border-[#FF4757]/40 text-xs text-[#FF4757]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-medium text-[#CBD5E1]">Password</label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-xs text-[#00B8FF] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-3 text-[#64748B] hover:text-[#F8FAFC]"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
              >
                <span>{loading ? 'Authenticating...' : 'Login to Dashboard'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="text-center text-xs text-[#94A3B8] mt-6">
              New to KAVACH?{' '}
              <Link to="/register" className="text-[#00E5A8] font-medium hover:underline">
                Create a protected account
              </Link>
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-[#00B8FF] mb-2">
              <KeyRound className="w-5 h-5" />
              <h2 className="text-xl font-bold text-[#F8FAFC]">Reset Password</h2>
            </div>
            <p className="text-xs text-[#94A3B8]">
              Enter your registered email address to request a password reset token.
            </p>

            {resetMsg && (
              <div className="mt-4 p-3 rounded-xl bg-[#00E5A8]/10 border border-[#00E5A8]/30 text-xs text-[#00E5A8]">
                {resetMsg}
              </div>
            )}

            <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full px-4 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00B8FF]"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#00B8FF] text-[#080D19] font-semibold text-sm cursor-pointer"
              >
                Send Reset Request
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotOpen(false);
                  setResetMsg('');
                }}
                className="w-full py-2 text-xs text-[#94A3B8] hover:text-white cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}

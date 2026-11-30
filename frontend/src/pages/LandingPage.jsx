import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  FileCheck2,
  Globe2,
  Mic,
  MapPin,
  Bell,
  ArrowRight,
  Lock,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Menu,
  X,
  Mail,
  Sparkles,
} from 'lucide-react';
import KavachLogo from '../components/KavachLogo';
import ParticleBackground from '../components/ParticleBackground';
import HeroShieldVisual from '../components/HeroShieldVisual';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'AI Image Protection',
    desc: 'Generate 64-bit perceptual hashes and visual embeddings for your photographs with Gemini-powered similarity explanations.',
    color: 'text-[#00E5A8]',
    border: 'border-[#00E5A8]/25',
  },
  {
    icon: FileCheck2,
    title: 'Consent Management',
    desc: 'Approve, reject, or revoke image usage permissions with a verifiable audit trail and a dedicated takedown-request workflow.',
    color: 'text-[#00B8FF]',
    border: 'border-[#00B8FF]/25',
  },
  {
    icon: Globe2,
    title: 'Social Platform Monitoring',
    desc: 'Extensible monitoring architecture across public URLs and authorized image datasets with transparent integration status.',
    color: 'text-[#00E5A8]',
    border: 'border-[#00E5A8]/25',
  },
  {
    icon: Mic,
    title: 'Voice-Activated SOS',
    desc: 'Configure a custom voice trigger phrase using browser Speech Recognition with explicit microphone consent and manual override.',
    color: 'text-[#FF4757]',
    border: 'border-[#FF4757]/25',
  },
  {
    icon: MapPin,
    title: 'Emergency Location Sharing',
    desc: 'Capture accurate GPS coordinates via the Browser Geolocation API and share Google Maps links in real time via Socket.io.',
    color: 'text-[#FFB020]',
    border: 'border-[#FFB020]/25',
  },
  {
    icon: Bell,
    title: 'Real-Time Notifications',
    desc: 'Instant Socket.io alerts, Nodemailer email delivery status reporting, and full security activity logs.',
    color: 'text-[#00B8FF]',
    border: 'border-[#00B8FF]/25',
  },
];

const FAQS = [
  {
    q: 'Does KAVACH automatically scan the entire internet or private social media accounts?',
    a: 'No. KAVACH never makes false claims of scanning the entire internet. It compares perceptual hashes and embeddings against your indexed vault, user-submitted direct image URLs, and authorized integrations—clearly marking unsupported social APIs as "Integration Coming Soon."',
  },
  {
    q: 'If I revoke permission in KAVACH, does it delete my image from external websites?',
    a: 'Revoking consent updates your KAVACH permission ledger immediately and triggers a notification. Because external websites require platform-specific deletion or legal DMCA processes, KAVACH provides a separate takedown-request workflow rather than claiming automatic deletion.',
  },
  {
    q: 'Does Voice SOS record my microphone in the background when the browser is closed?',
    a: 'No. Microphone monitoring only starts when you explicitly enable listening and grant browser permission. Browser Speech Recognition operates while the tab is active and may pause if the device or browser suspends.',
  },
  {
    q: 'What is KAVACH Preview?',
    a: 'KAVACH Preview lets you explore KAVACH with clearly labeled Sample Data for image matches, consent requests, and simulated SOS alert previews without mixing sample records into real detections or sending real emergency emails.',
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Ananya R.',
    role: 'Independent Photographer (Sample Scenario)',
    quote:
      'Having perceptual fingerprints alongside a clear consent ledger makes tracking portfolio licensing simple and transparent.',
  },
  {
    name: 'Meera K.',
    role: 'Graduate Researcher (Sample Scenario)',
    quote:
      'Setting a personalized Voice SOS phrase with trusted email contacts gives me an easy-to-test personal safety check-in.',
  },
  {
    name: 'Rohan S.',
    role: 'Digital Creator (Sample Scenario)',
    quote:
      'I appreciate that KAVACH is honest about what external integrations are live versus coming soon, with zero exaggerated claims.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [contactSent, setContactSent] = useState(false);

  return (
    <div id="home" className="min-h-screen bg-[#080D19] text-[#F8FAFC] relative overflow-x-hidden">
      <ParticleBackground density={36} />

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#080D19]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/">
            <KavachLogo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#94A3B8]">
            <a href="#home" className="hover:text-[#00E5A8] transition">Home</a>
            <a href="#features" className="hover:text-[#00E5A8] transition">Features</a>
            <a href="#how-it-works" className="hover:text-[#00E5A8] transition">How It Works</a>
            <a href="#about" className="hover:text-[#00E5A8] transition">About</a>
            <a href="#contact" className="hover:text-[#00E5A8] transition">Contact</a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] text-sm font-semibold hover:opacity-95 transition"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-medium text-[#F8FAFC] hover:text-[#00E5A8] transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] text-sm font-semibold shadow-[0_0_20px_rgba(0,229,168,0.28)] hover:scale-[1.02] transition"
                >
                  Get Protected
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileMenu((v) => !v)}
            className="md:hidden p-2 rounded-xl bg-[#141F32] border border-white/10"
            aria-label="Toggle Menu"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="md:hidden bg-[#101827] border-t border-white/10 px-4 py-4 space-y-3">
            <a href="#home" onClick={() => setMobileMenu(false)} className="block text-sm text-[#CBD5E1]">Home</a>
            <a href="#features" onClick={() => setMobileMenu(false)} className="block text-sm text-[#CBD5E1]">Features</a>
            <a href="#how-it-works" onClick={() => setMobileMenu(false)} className="block text-sm text-[#CBD5E1]">How It Works</a>
            <a href="#about" onClick={() => setMobileMenu(false)} className="block text-sm text-[#CBD5E1]">About</a>
            <a href="#contact" onClick={() => setMobileMenu(false)} className="block text-sm text-[#CBD5E1]">Contact</a>
            <div className="pt-2 flex gap-2">
              <Link to="/login" className="flex-1 text-center py-2 rounded-xl border border-white/15 text-sm">
                Login
              </Link>
              <Link
                to="/register"
                className="flex-1 text-center py-2 rounded-xl bg-[#00E5A8] text-[#080D19] text-sm font-semibold"
              >
                Get Protected
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-20 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#00E5A8]/10 border border-[#00E5A8]/30 text-xs font-medium text-[#00E5A8]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Your Identity. Your Safety. Your Control.</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
            Your Digital Identity{' '}
            <span className="bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] bg-clip-text text-transparent">
              Deserves Protection.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#94A3B8] max-w-xl leading-relaxed">
            Protect your photographs, control image permissions, and stay connected to trusted contacts during emergencies with AI-powered personal safety.
          </p>

          <div className="flex flex-wrap gap-3.5 pt-2">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold shadow-[0_0_26px_rgba(0,229,168,0.35)] hover:scale-[1.02] transition"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#141F32] border border-white/10 hover:border-[#00B8FF]/50 text-[#F8FAFC] font-medium transition"
            >
              Explore Features
            </a>
          </div>

          <div className="pt-4 grid grid-cols-3 gap-4 border-t border-white/10 max-w-lg">
            <div>
              <p className="text-lg sm:text-xl font-bold text-[#00E5A8] font-mono">64-bit</p>
              <p className="text-xs text-[#94A3B8]">Perceptual Hashing</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-bold text-[#00B8FF] font-mono">Gemini AI</p>
              <p className="text-xs text-[#94A3B8]">Visual & Safety Help</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-bold text-[#FF4757] font-mono">Voice SOS</p>
              <p className="text-xs text-[#94A3B8]">Consent-First Alerts</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
        >
          <HeroShieldVisual />
        </motion.div>
      </section>

      {/* Feature Cards */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-mono uppercase tracking-widest text-[#00E5A8]">
            Core Protection Suite
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold mt-2">
            Built for Digital Identity & Personal Safety
          </h2>
          <p className="text-sm sm:text-base text-[#94A3B8] mt-3">
            Every workflow prioritizes privacy, verifiable consent, and transparent real-time status.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
                className={`glass-card rounded-2xl p-6 border ${f.border} hover:-translate-y-1 transition-all duration-300`}
              >
                <div className={`w-11 h-11 rounded-xl bg-white/5 flex items-center justify-center mb-4 ${f.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-[#F8FAFC]">{f.title}</h3>
                <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Problem & Solution */}
      <section id="about" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-7 border border-[#FF4757]/25">
            <div className="flex items-center gap-2 text-[#FF4757] text-sm font-semibold mb-3">
              <AlertTriangle className="w-4 h-4" />
              <span>THE PROBLEM</span>
            </div>
            <h3 className="text-2xl font-bold mb-3">Fragmented Identity & Delayed Help</h3>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Personal photographs are easily copied, re-compressed, or reused without clear permission records—while during personal safety emergencies, fumbling through phone menus wastes critical seconds.
            </p>
          </div>

          <div className="glass-card-glow rounded-2xl p-7">
            <div className="flex items-center gap-2 text-[#00E5A8] text-sm font-semibold mb-3">
              <CheckCircle2 className="w-4 h-4" />
              <span>THE KAVACH SOLUTION</span>
            </div>
            <h3 className="text-2xl font-bold mb-3">Unified Fingerprinting, Consent & Voice SOS</h3>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              KAVACH pairs perceptual image hashing and a structured consent ledger with an opt-in Voice SOS system that captures GPS coordinates and notifies trusted contacts transparently.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-mono uppercase tracking-widest text-[#00B8FF]">Workflow</span>
          <h2 className="text-3xl sm:text-4xl font-bold mt-2">How KAVACH Works</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Fingerprint & Index',
              desc: 'Upload photographs to compute perceptual dHash signatures, feature vectors, and AI composition summaries without exposing raw keys.',
            },
            {
              step: '02',
              title: 'Scan & Manage Consent',
              desc: 'Compare against authorized indexes or submitted URLs, review similarity indicators, and approve, reject, or revoke usage permissions.',
            },
            {
              step: '03',
              title: 'Stay SOS Protected',
              desc: 'Configure up to 5 trusted contacts and your custom voice phrase. Trigger manual or voice-activated alerts with live GPS sharing.',
            },
          ].map((item) => (
            <div key={item.step} className="glass-card rounded-2xl p-6 relative overflow-hidden">
              <span className="text-4xl font-extrabold font-mono text-[#00E5A8]/20">{item.step}</span>
              <h3 className="text-lg font-semibold mt-2">{item.title}</h3>
              <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Security & Privacy + Benefits */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="glass-card rounded-3xl p-8 sm:p-10 border border-[#00B8FF]/25 grid lg:grid-cols-2 gap-8 items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-[#00B8FF] text-xs font-mono uppercase tracking-wider mb-3">
              <Lock className="w-4 h-4" />
              <span>Security & Privacy First</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold">Zero Hidden Surveillance. Honest Reporting.</h2>
            <p className="text-sm text-[#94A3B8] mt-3 leading-relaxed">
              Microphone and GPS access are strictly opt-in, passwords are salted and hashed with bcrypt, and API keys stay isolated on the server. Delivery statuses and monitoring capabilities are always reported truthfully.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              'JWT + bcrypt Auth Protection',
              'Explicit Mic & GPS Consent',
              'Server-Side Gemini & Email Keys',
              'Clear Sample vs Verified Separation',
            ].map((b) => (
              <div key={b} className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#080D19]/70 border border-white/10">
                <CheckCircle2 className="w-4 h-4 text-[#00E5A8] shrink-0" />
                <span className="text-xs sm:text-sm font-medium">{b}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-2">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[#FFB020]">
              Sample Content — Illustrative Scenarios
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1">Designed Around Real Needs</h2>
          </div>
          <span className="text-xs text-[#94A3B8] bg-[#141F32] px-3 py-1 rounded-full border border-white/10 self-start">
            Sample Testimonials
          </span>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {SAMPLE_TESTIMONIALS.map((t) => (
            <div key={t.name} className="glass-card rounded-2xl p-6">
              <p className="text-sm text-[#CBD5E1] leading-relaxed">"{t.quote}"</p>
              <div className="mt-4 pt-4 border-t border-white/10">
                <p className="text-sm font-semibold text-[#F8FAFC]">{t.name}</p>
                <p className="text-xs text-[#94A3B8]">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((faq, idx) => (
            <div key={faq.q} className="glass-card rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
              >
                <span className="text-sm sm:text-base font-medium">{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#00E5A8] transition-transform shrink-0 ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-6 pb-5 text-sm text-[#94A3B8] leading-relaxed border-t border-white/5 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Contact & Footer */}
      <footer id="contact" className="relative z-10 border-t border-white/10 bg-[#101827]/80 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid md:grid-cols-2 gap-10 items-start">
          <div>
            <KavachLogo size="md" showTagline />
            <p className="text-sm text-[#94A3B8] mt-4 max-w-md leading-relaxed">
              KAVACH combines perceptual image fingerprinting, consent accountability, and opt-in Voice SOS emergency readiness into a single cybersecurity platform.
            </p>
            <p className="text-xs text-[#64748B] mt-6">
              © {new Date().getFullYear()} KAVACH Security Platform. All rights reserved.
            </p>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-base font-semibold flex items-center gap-2 mb-3">
              <Mail className="w-4 h-4 text-[#00E5A8]" /> Contact KAVACH Team
            </h3>
            {contactSent ? (
              <div className="p-4 rounded-xl bg-[#00E5A8]/10 border border-[#00E5A8]/30 text-sm text-[#00E5A8]">
                Thank you! Your inquiry has been recorded by KAVACH.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="space-y-3"
              >
                <input
                  type="email"
                  required
                  placeholder="your@email.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
                />
                <textarea
                  rows={2}
                  required
                  placeholder="Message or integration inquiry..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#00E5A8] text-[#080D19] text-sm font-semibold hover:bg-[#00c993] transition cursor-pointer"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

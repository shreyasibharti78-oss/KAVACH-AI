import { motion } from 'framer-motion';
import { ShieldCheck, Fingerprint, Lock, Radio, Cpu, Eye } from 'lucide-react';

export default function HeroShieldVisual() {
  return (
    <div className="relative w-full max-w-[440px] aspect-square mx-auto flex items-center justify-center select-none">
      {/* Ambient Radial Glow */}
      <div className="absolute inset-8 rounded-full bg-gradient-to-tr from-[#00E5A8]/20 via-[#00B8FF]/15 to-transparent blur-3xl" />

      {/* Outer Rotating Protection Ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-4 rounded-full border border-dashed border-[#00E5A8]/30"
      />

      {/* Middle Counter-Rotating Ring */}
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-12 rounded-full border border-[#00B8FF]/30"
      >
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#00B8FF] shadow-[0_0_12px_#00B8FF]" />
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#00E5A8] shadow-[0_0_12px_#00E5A8]" />
      </motion.div>

      {/* Core Shield Container */}
      <div className="relative z-10 w-48 h-56 sm:w-56 sm:h-64 flex items-center justify-center">
        <svg viewBox="0 0 200 230" className="w-full h-full drop-shadow-[0_0_28px_rgba(0,229,168,0.28)]">
          <defs>
            <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00E5A8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#00B8FF" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="shieldStroke" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00E5A8" />
              <stop offset="100%" stopColor="#00B8FF" />
            </linearGradient>
          </defs>
          <path
            d="M100 12 L180 46 V108 C180 162 146 202 100 218 C54 202 20 162 20 108 V46 L100 12 Z"
            fill="url(#shieldGrad)"
            stroke="url(#shieldStroke)"
            strokeWidth="3"
          />
          <path
            d="M100 28 L164 56 V107 C164 152 136 186 100 200 C64 186 36 152 36 107 V56 L100 28 Z"
            fill="rgba(8, 13, 25, 0.72)"
            stroke="rgba(0, 229, 168, 0.25)"
            strokeWidth="1.5"
          />
        </svg>

        {/* Scanning Beam Inside Shield */}
        <motion.div
          animate={{ y: [-54, 54, -54] }}
          transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-32 h-0.5 bg-gradient-to-r from-transparent via-[#00E5A8] to-transparent shadow-[0_0_14px_#00E5A8]"
        />

        {/* Center Shield Emblem */}
        <div className="absolute flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#00E5A8]/15 border border-[#00E5A8]/40 flex items-center justify-center mb-2">
            <ShieldCheck className="w-8 h-8 text-[#00E5A8]" />
          </div>
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#00E5A8]">
            AI GUARDIAN
          </span>
          <span className="text-[10px] text-[#94A3B8] mt-0.5">pHash + Voice SOS</span>
        </div>
      </div>

      {/* Floating Security Nodes */}
      <motion.div
        animate={{ y: [-5, 5, -5] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-6 left-2 sm:left-4 glass-card px-3 py-2 rounded-xl flex items-center gap-2 border border-[#00E5A8]/30"
      >
        <Fingerprint className="w-4 h-4 text-[#00E5A8]" />
        <div className="text-left">
          <p className="text-[10px] text-[#94A3B8]">Perceptual Hash</p>
          <p className="text-xs font-semibold text-[#F8FAFC] font-mono">64-bit Active</p>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [5, -5, 5] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-12 right-0 sm:right-2 glass-card px-3 py-2 rounded-xl flex items-center gap-2 border border-[#00B8FF]/30"
      >
        <Cpu className="w-4 h-4 text-[#00B8FF]" />
        <div className="text-left">
          <p className="text-[10px] text-[#94A3B8]">Gemini AI</p>
          <p className="text-xs font-semibold text-[#F8FAFC]">Visual Analysis</p>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [-4, 6, -4] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-10 left-0 sm:left-2 glass-card px-3 py-2 rounded-xl flex items-center gap-2 border border-[#FF4757]/35"
      >
        <Radio className="w-4 h-4 text-[#FF4757]" />
        <div className="text-left">
          <p className="text-[10px] text-[#94A3B8]">Voice SOS</p>
          <p className="text-xs font-semibold text-[#F8FAFC]">Ready & Safe</p>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [4, -6, 4] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-8 right-2 sm:right-6 glass-card px-3 py-2 rounded-xl flex items-center gap-2 border border-[#00E5A8]/30"
      >
        <Lock className="w-4 h-4 text-[#00E5A8]" />
        <div className="text-left">
          <p className="text-[10px] text-[#94A3B8]">Consent Ledger</p>
          <p className="text-xs font-semibold text-[#F8FAFC]">Encrypted</p>
        </div>
      </motion.div>

      <div className="sr-only">
        <Eye />
      </div>
    </div>
  );
}

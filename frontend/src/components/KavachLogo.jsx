export default function KavachLogo({ size = 'md', showTagline = false }) {
  const sizes = {
    sm: { icon: 'w-7 h-7', text: 'text-lg' },
    md: { icon: 'w-9 h-9', text: 'text-xl' },
    lg: { icon: 'w-11 h-11', text: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className={`${s.icon} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#00E5A8]/20 to-[#00B8FF]/20 border border-[#00E5A8]/40 shadow-[0_0_16px_rgba(0,229,168,0.2)]`}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
          <path
            d="M12 2.5L4.5 5.75V11.5C4.5 16.4 7.7 20.85 12 22C16.3 20.85 19.5 16.4 19.5 11.5V5.75L12 2.5Z"
            stroke="#00E5A8"
            strokeWidth="1.8"
            strokeLinejoin="round"
            fill="rgba(0, 229, 168, 0.1)"
          />
          <path
            d="M9.5 12.2L11.2 13.9L14.8 10.1"
            stroke="#00B8FF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${s.text} font-bold tracking-wider text-[#F8FAFC]`}>
          KAV<span className="text-[#00E5A8]">ACH</span>
        </span>
        {showTagline && (
          <span className="text-[10px] tracking-widest uppercase text-[#94A3B8] mt-0.5">
            Identity & Safety
          </span>
        )}
      </div>
    </div>
  );
}

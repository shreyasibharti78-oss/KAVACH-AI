/**
 * HTML5 Web Audio API helper for SOS alert tones without external audio asset dependencies.
 */
export const playEmergencyTone = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // 3 short urgent pulses
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now + i * 0.28);
      osc.frequency.exponentialRampToValueAtTime(580, now + i * 0.28 + 0.18);

      gain.gain.setValueAtTime(0.001, now + i * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.28 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.28 + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + i * 0.28);
      osc.stop(now + i * 0.28 + 0.22);
    }

    setTimeout(() => ctx.close().catch(() => null), 1200);
  } catch {
    // Audio playback blocked or unsupported
  }
};

export const playChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(990, ctx.currentTime + 0.14);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
    setTimeout(() => ctx.close().catch(() => null), 400);
  } catch {
    // Ignore
  }
};

import { useState, useRef, useEffect } from 'react';
import { ShieldAlert, AlertOctagon, Send, Sparkles, Trash2 } from 'lucide-react';
import api from '../services/api';

const SAFETY_QUICK_PROMPTS = [
  'I feel unsafe while travelling.',
  'How do I activate emergency SOS?',
  'How do I share my location?',
  'Find nearby police stations.',
  'How do I configure emergency contacts?',
];

const renderFormatted = (text) => {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-semibold text-[#00E5A8]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    )
  );
};

export default function KavachSafetyAI({ onImmediateSOS }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'I am **KAVACH SAFETY AI**. If you are in immediate danger, tap the red **EMERGENCY SOS** button above or call **112** right away—never wait for chat guidance.\n\nChoose a quick prompt below or ask for safety guidance.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendPrompt = async (promptText) => {
    const query = (promptText ?? input).trim();
    if (!query || loading) return;

    const next = [...messages, { role: 'user', content: query }];
    setMessages(next);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/ai/safety-chat', {
        message: query,
        history: next.slice(-8),
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            err.response?.data?.message ||
            'Safety AI unavailable (you may be offline). Use the EMERGENCY SOS button or dial 112 directly.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card-glow rounded-2xl overflow-hidden border border-[#00B8FF]/35 flex flex-col">
      {/* Header + Immediate SOS Override */}
      <div className="px-5 py-3.5 bg-[#101827] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#00B8FF]/15 border border-[#00B8FF]/40 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4 text-[#00B8FF]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">KAVACH SAFETY AI</h3>
            <p className="text-[11px] text-[#94A3B8]">
              Guidance only — does not replace emergency services
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onImmediateSOS}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF4757] text-white text-xs font-extrabold shadow-[0_0_18px_rgba(255,71,87,0.45)] hover:opacity-95 cursor-pointer"
          >
            <AlertOctagon className="w-4 h-4" />
            <span>EMERGENCY SOS</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setMessages([
                {
                  role: 'assistant',
                  content:
                    'Chat cleared. Use the red EMERGENCY SOS button anytime for immediate activation.',
                },
              ])
            }
            className="p-2 rounded-xl bg-white/5 text-[#94A3B8] hover:text-white cursor-pointer"
            title="Clear safety chat"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="px-4 py-2.5 bg-[#080D19]/70 border-b border-white/5 flex flex-wrap gap-1.5">
        <span className="text-[10px] uppercase tracking-wider text-[#64748B] flex items-center gap-1 mr-1">
          <Sparkles className="w-3 h-3 text-[#00E5A8]" /> Quick Prompts:
        </span>
        {SAFETY_QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => sendPrompt(qp)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-[#141F32] hover:bg-[#00B8FF]/15 border border-white/10 hover:border-[#00B8FF]/40 text-[#CBD5E1] transition cursor-pointer"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="h-64 overflow-y-auto p-4 space-y-3">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-[#00B8FF] text-[#080D19] font-medium rounded-br-sm'
                  : 'bg-[#101827] border border-white/10 text-[#F8FAFC] rounded-bl-sm'
              }`}
            >
              {m.role === 'user' ? m.content : renderFormatted(m.content)}
            </div>
          </div>
        ))}
        {loading && (
          <div className="text-xs text-[#94A3B8] animate-pulse">KAVACH SAFETY AI is typing...</div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt();
        }}
        className="p-3 bg-[#101827] border-t border-white/10 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask KAVACH SAFETY AI for safety guidance..."
          className="flex-1 bg-[#080D19] border border-white/10 rounded-xl px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#00B8FF]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-2 rounded-xl bg-[#00B8FF] text-[#080D19] font-semibold text-xs disabled:opacity-40 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

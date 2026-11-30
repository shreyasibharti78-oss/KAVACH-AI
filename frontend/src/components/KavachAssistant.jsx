import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X, Send, Trash2, Sparkles, Shield } from 'lucide-react';
import api from '../services/api';

const SUGGESTED_QUESTIONS = [
  'How does perceptual image hashing protect my photos?',
  'What happens when I revoke image consent?',
  'How do I configure Voice SOS safely?',
  'How can I improve my Digital Identity Score?',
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

export default function KavachAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am **KAVACH AI**. Ask me how to protect photographs, interpret similarity scores, manage consent permissions, or set up Voice SOS and emergency contacts.',
    },
  ]);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  const sendMessage = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const nextMessages = [...messages, { role: 'user', content: query }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/ai/chat', {
        message: query,
        history: nextMessages.slice(-8),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.data.reply,
          provider: data.data.provider,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            err.response?.data?.message ||
            'Unable to reach KAVACH AI right now. Please check your backend connection.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: 'assistant',
        content: 'Chat cleared. How can I assist with your digital identity or personal safety today?',
      },
    ]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            className="mb-3 w-[calc(100vw-2.5rem)] sm:w-96 h-[510px] max-h-[75vh] glass-card-glow rounded-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-[#101827]/95 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#00E5A8]/15 border border-[#00E5A8]/40 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-[#00E5A8]" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#F8FAFC]">KAVACH AI</span>
                    <span className="w-2 h-2 rounded-full bg-[#00E5A8] animate-pulse" />
                  </div>
                  <p className="text-[11px] text-[#94A3B8]">Identity & Safety Assistant</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={clearChat}
                  title="Clear chat"
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  title="Close assistant"
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-medium rounded-br-sm'
                        : 'bg-[#101827] border border-white/10 text-[#F8FAFC] rounded-bl-sm'
                    }`}
                  >
                    {msg.role === 'user' ? msg.content : renderFormatted(msg.content)}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-[#101827] border border-white/10 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#00E5A8] animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-2 h-2 rounded-full bg-[#00E5A8] animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-2 h-2 rounded-full bg-[#00E5A8] animate-bounce" />
                  </div>
                </div>
              )}

              {messages.length <= 2 && !loading && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#00B8FF]" /> Suggested Questions
                  </p>
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="w-full text-left text-xs px-3 py-2 rounded-xl bg-white/5 hover:bg-[#00E5A8]/10 border border-white/5 hover:border-[#00E5A8]/30 text-[#CBD5E1] transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 border-t border-white/10 bg-[#101827]/95 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask KAVACH AI..."
                className="flex-1 bg-[#080D19] border border-white/10 rounded-xl px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#00E5A8]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-2.5 rounded-xl bg-[#00E5A8] text-[#080D19] font-semibold hover:bg-[#00c993] disabled:opacity-40 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="group flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold shadow-[0_0_25px_rgba(0,229,168,0.4)] hover:scale-105 transition cursor-pointer"
      >
        <Shield className="w-5 h-5" />
        <span className="text-sm tracking-wide">KAVACH AI</span>
      </button>
    </div>
  );
}

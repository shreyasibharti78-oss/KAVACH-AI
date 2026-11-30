import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ScanSearch,
  AlertTriangle,
  ExternalLink,
  Sparkles,
  Info,
  CheckCircle2,
} from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ImageScannerPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('imageId') || '';

  const [images, setImages] = useState([]);
  const [matches, setMatches] = useState([]);
  const [selectedImageId, setSelectedImageId] = useState(initialId);
  const [sourceUrl, setSourceUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [imgRes, matchRes] = await Promise.all([api.get('/images'), api.get('/matches')]);
      const imgs = imgRes.data.data.images || [];
      setImages(imgs);
      setMatches(matchRes.data.data.matches || []);
      if (!selectedImageId && imgs.length > 0) {
        setSelectedImageId(imgs[0]._id);
      }
    } catch {
      // handled
    }
  }, [selectedImageId]);

  useEffect(() => {
    loadData();
  }, [loadData, user?.preferences?.demoMode]);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!selectedImageId) {
      return setFeedback({ type: 'error', text: 'Please select a protected image to scan.' });
    }
    setScanning(true);
    setFeedback(null);
    try {
      const { data } = await api.post(`/images/${selectedImageId}/scan`, {
        sourceUrl: sourceUrl.trim() || undefined,
      });
      setFeedback({
        type: 'success',
        text: `Scan complete! Recorded ${data.data.newMatches.length} new match(es) across authorized index${sourceUrl ? ' & submitted URL' : ''}.`,
      });
      setSourceUrl('');
      loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Scan failed.',
      });
    } finally {
      setScanning(false);
    }
  };

  const badgeStyle = (status) => {
    if (status === 'High Similarity') return 'bg-[#FF4757]/15 text-[#FF4757] border-[#FF4757]/40';
    if (status === 'Medium Similarity') return 'bg-[#FFB020]/15 text-[#FFB020] border-[#FFB020]/40';
    return 'bg-[#00B8FF]/15 text-[#00B8FF] border-[#00B8FF]/40';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ScanSearch className="w-6 h-6 text-[#00B8FF]" />
          <span>Image Similarity Scanner</span>
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Compare protected images against KAVACH&apos;s authorized vault index or a user-submitted direct image URL.
        </p>
      </div>

      {/* Transparency Notice */}
      <div className="p-4 rounded-2xl bg-[#00B8FF]/10 border border-[#00B8FF]/30 flex items-start gap-3 text-xs text-[#CBD5E1]">
        <Info className="w-4 h-4 text-[#00B8FF] shrink-0 mt-0.5" />
        <p>
          <strong>Analytical Integrity:</strong> KAVACH compares perceptual hashes and visual embeddings against authorized datasets and user-submitted URLs only—it does not claim to crawl the entire internet. Visual similarity scores are analytical indicators and do <strong>not</strong> constitute proof of unauthorized use.
        </p>
      </div>

      {/* Scan Runner */}
      <form onSubmit={handleScan} className="glass-card-glow rounded-2xl p-6 space-y-4">
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">Select Protected Image</label>
            <select
              value={selectedImageId}
              onChange={(e) => setSelectedImageId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
            >
              {images.length === 0 && <option value="">No protected images uploaded</option>}
              {images.map((img) => (
                <option key={img._id} value={img._id}>
                  {img.isDemo ? '[SAMPLE] ' : ''}{img.title} ({img.imageHash})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs text-[#94A3B8] mb-1.5">
              Optional Direct Image URL to Compare (JPG/PNG/WEBP)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg (leave blank to scan vault index)"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
              />
              <button
                type="submit"
                disabled={scanning || images.length === 0}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold text-sm disabled:opacity-40 cursor-pointer shrink-0"
              >
                {scanning ? 'Scanning...' : 'Run Similarity Scan'}
              </button>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs border flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[#00E5A8]/10 border-[#00E5A8]/35 text-[#00E5A8]'
                : 'bg-[#FF4757]/10 border-[#FF4757]/35 text-[#FF4757]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}
      </form>

      {/* Similarity Detection Results */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Similarity Detection Results ({matches.length})</h2>

        {matches.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
            No similarity matches recorded yet. Upload two variants or submit a direct image URL above, or enable KAVACH Preview to inspect sample match reports.
          </div>
        ) : (
          <div className="grid gap-5">
            {matches.map((m) => (
              <div key={m._id} className="glass-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${badgeStyle(m.detectionStatus)}`}>
                      {m.detectionStatus} — {m.similarityScore}%
                    </span>
                    {m.isDemo && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFB020]/20 text-[#FFB020] border border-[#FFB020]/40">
                        SAMPLE DATA
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[#94A3B8] font-mono">
                    Detected: {new Date(m.detectedAt).toLocaleString()}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
                  {/* Uploaded Image */}
                  <div className="p-3 rounded-xl bg-[#080D19]/70 border border-white/10 flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(m.imageId?.imageUrl)}
                      alt="Uploaded"
                      className="w-16 h-16 rounded-lg object-cover bg-black/40"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#94A3B8]">Uploaded Reference</p>
                      <p className="text-xs font-semibold truncate">{m.imageId?.title || 'Protected Image'}</p>
                    </div>
                  </div>

                  {/* Potential Matching Image */}
                  <div className="p-3 rounded-xl bg-[#080D19]/70 border border-white/10 flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(m.matchedImageUrl || m.imageId?.imageUrl)}
                      alt="Matched"
                      className="w-16 h-16 rounded-lg object-cover bg-black/40"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#94A3B8]">Potential Match</p>
                      <p className="text-xs font-semibold truncate">{m.platform}</p>
                    </div>
                  </div>

                  {/* Similarity Score Bar */}
                  <div className="p-3 rounded-xl bg-[#080D19]/70 border border-white/10">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#94A3B8]">Similarity Score</span>
                      <span className="font-mono font-bold text-[#00E5A8]">{m.similarityScore}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#00B8FF] to-[#00E5A8]"
                        style={{ width: `${m.similarityScore}%` }}
                      />
                    </div>
                  </div>

                  {/* Source URL */}
                  <div className="p-3 rounded-xl bg-[#080D19]/70 border border-white/10">
                    <p className="text-[11px] text-[#94A3B8]">Source Reference</p>
                    {m.sourceUrl ? (
                      <a
                        href={resolveMediaUrl(m.sourceUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-[#00B8FF] hover:underline flex items-center gap-1 truncate mt-0.5"
                      >
                        <span className="truncate">{m.sourceUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="text-xs text-[#64748B] mt-0.5">Internal Index</p>
                    )}
                  </div>
                </div>

                {(m.aiExplanation || m.possibleModifications) && (
                  <div className="p-3.5 rounded-xl bg-[#101827] border border-white/10 text-xs space-y-1">
                    <p className="text-[#00E5A8] font-medium flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> AI Visual Comparison Summary
                    </p>
                    <p className="text-[#CBD5E1]">{m.aiExplanation}</p>
                    {m.possibleModifications && (
                      <p className="text-[#94A3B8]">
                        <strong>Possible Modifications:</strong> {m.possibleModifications}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

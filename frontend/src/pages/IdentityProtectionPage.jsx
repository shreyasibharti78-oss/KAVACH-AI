import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  UploadCloud,
  ShieldCheck,
  Trash2,
  ScanSearch,
  Sparkles,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function IdentityProtectionPage() {
  const { user } = useAuth();
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dragActive, setDragActive] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [title, setTitle] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null);

  const fileInputRef = useRef(null);

  const fetchImages = useCallback(async () => {
    try {
      const { data } = await api.get('/images');
      setImages(data.data.images || []);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchImages();
  }, [fetchImages, user?.preferences?.demoMode]);

  const handleFileSelect = (file) => {
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setMessage({ type: 'error', text: 'Only JPG, JPEG, PNG, and WEBP formats are supported.' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Maximum file size is 10MB.' });
      return;
    }
    setMessage(null);
    setSelectedFile(file);
    setTitle(file.name.replace(/\.[^/.]+$/, ''));
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    setUploadProgress(0);
    setMessage(null);

    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('title', title || selectedFile.name);

    try {
      const { data } = await api.post('/images/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });

      setMessage({
        type: 'success',
        text: `Protected! Perceptual hash ${data.data.image.imageHash} indexed (${data.data.matchesFound} vault match(es) noted).`,
      });
      setSelectedFile(null);
      setPreviewUrl('');
      setTitle('');
      fetchImages();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Image upload failed.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/images/${id}`);
      setImages((prev) => prev.filter((img) => img._id !== id));
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Delete failed.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#00E5A8]" />
            <span>Digital Identity Protection Vault</span>
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Upload personal photographs to compute 64-bit perceptual hashes (dHash), visual embeddings, and Gemini AI fingerprint analysis.
          </p>
        </div>
        <Link
          to="/image-scanner"
          className="px-4 py-2 rounded-xl bg-[#141F32] border border-[#00B8FF]/40 text-sm text-[#00B8FF] hover:bg-[#00B8FF]/10 transition"
        >
          Go to Image Scanner →
        </Link>
      </div>

      {/* Upload Card */}
      <form onSubmit={handleUpload} className="glass-card-glow rounded-2xl p-6 space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFileSelect(e.dataTransfer.files[0]);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition ${
            dragActive
              ? 'border-[#00E5A8] bg-[#00E5A8]/10'
              : 'border-white/15 hover:border-[#00E5A8]/50 bg-[#080D19]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(e) => handleFileSelect(e.target.files[0])}
            className="hidden"
          />

          {previewUrl ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <img
                src={previewUrl}
                alt="Preview"
                className="w-36 h-36 object-cover rounded-xl border border-[#00E5A8]/40"
              />
              <div className="text-left space-y-2">
                <p className="text-sm font-semibold text-[#F8FAFC]">{selectedFile?.name}</p>
                <p className="text-xs text-[#94A3B8]">
                  {(selectedFile?.size / 1024).toFixed(1)} KB • {selectedFile?.type}
                </p>
                <p className="text-xs text-[#00E5A8]">Click area to choose a different image</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <UploadCloud className="w-10 h-10 text-[#00E5A8] mx-auto" />
              <p className="text-sm font-medium text-[#F8FAFC]">
                Drag and drop your photograph here, or <span className="text-[#00E5A8] underline">browse</span>
              </p>
              <p className="text-xs text-[#94A3B8]">Supports JPG, JPEG, PNG, WEBP up to 10MB</p>
            </div>
          )}
        </div>

        {selectedFile && (
          <div className="grid sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#94A3B8] mb-1">Asset Label / Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., LinkedIn Headshot 2026"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00E5A8]"
              />
            </div>
            <button
              type="submit"
              disabled={uploading}
              className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] font-semibold text-sm hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
            >
              {uploading ? `Indexing (${uploadProgress}%)...` : 'Protect & Hash Image'}
            </button>
          </div>
        )}

        {uploading && (
          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}

        {message && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
              message.type === 'success'
                ? 'bg-[#00E5A8]/10 border-[#00E5A8]/35 text-[#00E5A8]'
                : 'bg-[#FF4757]/10 border-[#FF4757]/35 text-[#FF4757]'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}
      </form>

      {/* Vault List */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Protected Photographs ({images.length})</h2>
        {loading ? (
          <p className="text-sm text-[#94A3B8]">Loading vault...</p>
        ) : images.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center space-y-2">
            <ImageIcon className="w-10 h-10 text-[#64748B] mx-auto" />
            <p className="text-sm font-medium">Your protected image vault is empty</p>
            <p className="text-xs text-[#94A3B8]">
              Upload an image above to generate its perceptual hash and AI visual profile.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {images.map((img) => (
              <div key={img._id} className="glass-card rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex gap-4">
                  <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-[#080D19] border border-white/10 shrink-0">
                    <img
                      src={resolveMediaUrl(img.imageUrl)}
                      alt={img.title}
                      className="w-full h-full object-cover"
                    />
                    {img.isDemo && (
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#FFB020] text-[#080D19] text-[10px] font-bold">
                        SAMPLE
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-semibold truncate">{img.title}</h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                          img.scanStatus === 'Matches Found'
                            ? 'bg-[#FFB020]/15 text-[#FFB020]'
                            : 'bg-[#00E5A8]/15 text-[#00E5A8]'
                        }`}
                      >
                        {img.scanStatus}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-[#00B8FF] mt-1 truncate">
                      dHash: {img.imageHash}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-1">
                      Uploaded {new Date(img.uploadDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {img.aiAnalysis?.summary && (
                  <div className="p-3 rounded-xl bg-[#080D19]/75 border border-white/5 text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[#00E5A8] font-medium">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Fingerprint Analysis ({img.aiAnalysis.provider})</span>
                    </div>
                    <p className="text-[#CBD5E1] leading-relaxed">{img.aiAnalysis.summary}</p>
                    {img.aiAnalysis.modificationNotes && (
                      <p className="text-[#94A3B8] italic">{img.aiAnalysis.modificationNotes}</p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Link
                    to={`/image-scanner?imageId=${img._id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00B8FF]/15 text-[#00B8FF] hover:bg-[#00B8FF]/25 text-xs font-medium transition"
                  >
                    <ScanSearch className="w-3.5 h-3.5" />
                    <span>Scan Image</span>
                  </Link>
                  <button
                    onClick={() => handleDelete(img._id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF4757]/10 text-[#FF4757] hover:bg-[#FF4757]/20 text-xs font-medium transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

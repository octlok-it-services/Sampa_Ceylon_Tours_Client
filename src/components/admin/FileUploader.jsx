import { useState } from 'react';
import { api } from '../../config/api.js';

export function FileUploader({ uploadType, value, onChange, accept = 'image/*', label = 'Upload file' }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setError('');
    setUploading(true);
    setProgress(0);
    try {
      const form = new FormData();
      form.append('file', file);
      const r = await api.post('/admin/uploads/' + uploadType, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded * 100) / e.total));
        },
      });
      onChange(r.data.data.url);
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  const isVideo = value && /\.(mp4|webm)$/i.test(value);
  const isImage = value && !isVideo;

  return (
    <div className="space-y-2">
      {value && (
        <div className="aspect-video bg-cream-100 rounded-lg overflow-hidden relative">
          {isVideo ? (
            <video src={value} controls className="w-full h-full object-cover" />
          ) : isImage ? (
            <img src={value} alt="Uploaded" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-charcoal-400 text-xs">File uploaded</div>
          )}
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 text-white text-xs hover:bg-black/80"
          >
            ✕
          </button>
        </div>
      )}
      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cream-300 hover:bg-cream-50 cursor-pointer text-sm transition">
        {uploading ? 'Uploading… ' + progress + '%' : value ? 'Replace file' : label}
        <input type="file" accept={accept} onChange={handleFile} className="hidden" disabled={uploading} />
      </label>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

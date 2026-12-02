import React, { useRef, useState } from 'react';
import { api } from '../api/client';
import { compressImage, validateImageFile } from '../utils/image';
import { parseYouTubeId, youtubeThumb } from '../utils/youtube';
import { useAdmin } from './AdminContext';

/** Image field: UPLOAD ONLY (no URL box). Compresses in the browser, stores in Neon, returns /api/media/:id. */
export const ImageUpload = ({ value, onChange, label = 'Image', id, required }) => {
  const { notify } = useAdmin();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      notify(err, 'danger');
      return;
    }
    setBusy(true);
    try {
      const data = await compressImage(file);
      const r = await api('/api/admin/upload', { method: 'POST', admin: true, body: { data, name: file.name } });
      onChange(r.url);
      notify('Image uploaded');
    } catch (ex) {
      notify(ex.message || 'Upload failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="image-upload">
      <label className="form-label" htmlFor={id}>{label}{required && ' *'}</label>
      <div className="image-upload-box">
        {value ? <img src={value} alt="" className="image-upload-preview" /> : <div className="image-upload-empty"><i className="bi bi-image"></i><span>No image</span></div>}
        <div className="d-flex flex-column gap-2">
          <input ref={inputRef} id={id} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="d-none" onChange={onFile} data-testid={`${id}-input`} />
          <button type="button" className="btn btn-sm btn-danger" onClick={() => inputRef.current && inputRef.current.click()} disabled={busy}>
            <i className="bi bi-upload me-1"></i>{busy ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}
          </button>
          {value && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onChange('')} disabled={busy}>
              <i className="bi bi-x-lg me-1"></i>Remove
            </button>
          )}
          <small className="text-muted">JPG, PNG, WEBP or GIF · auto-compressed</small>
        </div>
      </div>
    </div>
  );
};

/** Paste a YouTube link → shows the video thumbnail instantly. */
export const YouTubeField = ({ value, onChange, id, label = 'YouTube video link', required }) => {
  const vid = parseYouTubeId(value);
  return (
    <div>
      <label className="form-label" htmlFor={id}>{label}{required && ' *'}</label>
      <input
        id={id}
        className={`form-control ${value && !vid ? 'is-invalid' : ''}`}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://www.youtube.com/watch?v=…  or  https://youtu.be/…"
      />
      {value && !vid && <div className="invalid-feedback">This doesn’t look like a YouTube video link.</div>}
      {vid && (
        <div className="yt-preview mt-2" data-testid="yt-preview">
          <img src={youtubeThumb(vid)} alt="YouTube thumbnail preview" />
          <div className="small">
            <div className="text-success fw-semibold"><i className="bi bi-check-circle-fill me-1"></i>Video detected</div>
            <div className="text-muted">ID: {vid}</div>
            <a href={`https://www.youtube.com/watch?v=${vid}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a>
          </div>
        </div>
      )}
    </div>
  );
};

/** Renders a single field definition (used by CrudPage and the settings page). */
export const Field = ({ f, form, setField, ctx }) => {
  const id = `f-${f.key}`;
  const v = form[f.key];
  const set = (val) => setField(f.key, val);
  switch (f.type) {
    case 'image':
      return <ImageUpload id={id} label={f.label} value={v} onChange={set} required={f.required} />;
    case 'youtube':
      return <YouTubeField id={id} label={f.label} value={v} onChange={set} required={f.required} />;
    case 'textarea':
      return (
        <div>
          <label className="form-label" htmlFor={id}>{f.label}{f.required && ' *'}</label>
          <textarea id={id} className="form-control" rows={f.rows || 3} value={v || ''} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} lang={f.lang} />
          {f.help && <div className="form-text">{f.help}</div>}
        </div>
      );
    case 'bool':
      return (
        <div className="form-check form-switch mt-2">
          <input id={id} type="checkbox" role="switch" className="form-check-input" checked={!!v} onChange={(e) => set(e.target.checked)} />
          <label className="form-check-label" htmlFor={id}>{f.label}</label>
        </div>
      );
    case 'select': {
      const options = typeof f.options === 'function' ? f.options(form, ctx) : f.options;
      return (
        <div>
          <label className="form-label" htmlFor={id}>{f.label}{f.required && ' *'}</label>
          <select id={id} className="form-select" value={v ?? ''} onChange={(e) => set(f.numeric ? (e.target.value ? Number(e.target.value) : null) : e.target.value)}>
            {f.placeholder !== false && <option value="">{f.placeholder || 'Select…'}</option>}
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {f.help && <div className="form-text">{f.help}</div>}
        </div>
      );
    }
    case 'tags':
      return (
        <div>
          <label className="form-label" htmlFor={id}>{f.label}</label>
          <input
            id={id}
            className="form-control"
            value={Array.isArray(v) ? v.join(', ') : v || ''}
            onChange={(e) => set(e.target.value.split(',').map((s) => s.trimStart()))}
            placeholder="comma, separated, tags"
          />
        </div>
      );
    default:
      return (
        <div>
          <label className="form-label" htmlFor={id}>{f.label}{f.required && ' *'}</label>
          <input
            id={id}
            type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'datetime' ? 'datetime-local' : f.type === 'url' ? 'url' : 'text'}
            className="form-control"
            value={v ?? ''}
            onChange={(e) => set(e.target.value)}
            placeholder={f.placeholder}
            lang={f.lang}
          />
          {f.help && <div className="form-text">{f.help}</div>}
        </div>
      );
  }
};

/** ISO → value for <input type="datetime-local"> in the browser's local time. */
export const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

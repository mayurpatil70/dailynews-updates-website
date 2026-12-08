import React, { useRef, useState } from 'react';
import { api } from '../api/client';
import { compressImage, validateImageFile } from '../utils/image';
import { parseYouTubeId, youtubeThumb } from '../utils/youtube';
import { parseBlocks, photoMarker, youtubeMarker } from '../utils/content';
import { useAdmin } from './AdminContext';

/** Validate, compress and upload one image file → "/api/media/:id". Throws a readable Error. */
export async function uploadImageFile(file) {
  const err = validateImageFile(file);
  if (err) throw new Error(err);
  const data = await compressImage(file);
  const r = await api('/api/admin/upload', { method: 'POST', admin: true, body: { data, name: file.name } });
  return r.url;
}

const isValidUrl = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch (e) {
    return false;
  }
};

/**
 * Form validation for admin field definitions. Supports: required, type url/youtube/email/number, min/max length (`max`),
 * and a custom `validate(value, form)` returning an error string. Hidden fields (showIf false) are skipped.
 */
export function validateFields(fields, form) {
  const errors = {};
  fields.forEach((f) => {
    if (!f.key || (f.showIf && !f.showIf(form))) return;
    const v = form[f.key];
    const empty = v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);
    if (f.required && empty) errors[f.key] = f.type === 'image' ? 'Please upload an image' : 'This field is required';
    else if (!empty && f.type === 'url' && !isValidUrl(String(v).trim())) errors[f.key] = 'Enter a full link starting with https://';
    else if (!empty && f.type === 'youtube' && !parseYouTubeId(v)) errors[f.key] = 'Paste a valid YouTube video link';
    else if (!empty && f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(v).trim())) errors[f.key] = 'Enter a valid email address';
    else if (!empty && f.type === 'number' && !Number.isFinite(Number(v))) errors[f.key] = 'Enter a number';
    else if (!empty && f.max && String(v).length > f.max) errors[f.key] = `Maximum ${f.max} characters (now ${String(v).length})`;
    else if (!empty && f.type === 'richtext') {
      const bad = parseBlocks(v).find((b) => b.type === 'invalid');
      if (bad) errors[f.key] = `Fix this media line: ${bad.raw.slice(0, 60)}`;
    }
    if (!errors[f.key] && f.validate) {
      const msg = f.validate(v, form);
      if (msg) errors[f.key] = msg;
    }
  });
  return errors;
}

const Counter = ({ value, max, ideal }) => {
  if (!max && !ideal) return null;
  const n = String(value || '').length;
  const over = max && n > max;
  const good = ideal && n >= ideal[0] && n <= ideal[1];
  return <span className={`field-counter ${over ? 'text-danger fw-bold' : good ? 'text-success' : 'text-muted'}`}>{n}{max ? `/${max}` : ''}{ideal ? ` · ideal ${ideal[0]}–${ideal[1]}` : ''}</span>;
};

const Feedback = ({ error }) => (error ? <div className="invalid-feedback d-block" role="alert">{error}</div> : null);

/**
 * Story editor: a textarea plus "Insert photo" (upload) and "Insert YouTube video" buttons that place a media line
 * at the cursor, between paragraphs. The website shows those lines as a photo / embedded video inside the story.
 */
export const RichTextField = ({ f, value, onChange, error }) => {
  const { notify } = useAdmin();
  const areaRef = useRef(null);
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [yt, setYt] = useState({ open: false, url: '', caption: '' });
  const id = `f-${f.key}`;
  const text = value || '';

  const insert = (marker) => {
    const el = areaRef.current;
    const pos = el ? el.selectionStart ?? text.length : text.length;
    const before = text.slice(0, pos).replace(/\s+$/, '');
    const after = text.slice(pos).replace(/^\s+/, '');
    const next = `${before}${before ? '\n\n' : ''}${marker}${after ? '\n\n' : ''}${after}`;
    onChange(next);
    requestAnimationFrame(() => {
      if (!el) return;
      const at = (before ? before.length + 2 : 0) + marker.length;
      el.focus();
      el.setSelectionRange(at, at);
    });
  };

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadImageFile(file);
      const caption = window.prompt('Photo caption (optional) / फोटो का कैप्शन (वैकल्पिक)', '') || '';
      insert(photoMarker(url, caption.replace(/[\]|]/g, '').trim()));
      notify('Photo added inside the story ✓');
    } catch (ex) {
      notify(ex.message || 'Upload failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const addVideo = () => {
    if (!parseYouTubeId(yt.url)) {
      notify('Paste a valid YouTube video link', 'danger');
      return;
    }
    insert(youtubeMarker(yt.url.trim(), yt.caption.replace(/[\]|]/g, '').trim()));
    setYt({ open: false, url: '', caption: '' });
    notify('YouTube video added inside the story ✓');
  };

  const media = parseBlocks(text).filter((b) => b.type !== 'p');

  return (
    <div className="richtext-field">
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-1">
        <label className="form-label mb-0" htmlFor={id}>{f.label}{f.required && ' *'}</label>
        <div className="btn-group btn-group-sm" role="group" aria-label="Insert media">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="d-none" onChange={onFile} data-testid={`${id}-photo-input`} />
          <button type="button" className="btn btn-outline-danger" onClick={() => fileRef.current && fileRef.current.click()} disabled={busy} data-testid={`${id}-insert-photo`}>
            <i className="bi bi-image me-1"></i>{busy ? 'Uploading…' : 'Insert photo'}
          </button>
          <button type="button" className="btn btn-outline-danger" onClick={() => setYt((x) => ({ ...x, open: !x.open }))} data-testid={`${id}-insert-video`}>
            <i className="bi bi-youtube me-1"></i>Insert YouTube video
          </button>
        </div>
      </div>
      {yt.open && (
        <div className="richtext-yt mb-2">
          <input className={`form-control form-control-sm ${yt.url && !parseYouTubeId(yt.url) ? 'is-invalid' : ''}`} placeholder="https://youtu.be/…" value={yt.url} onChange={(e) => setYt({ ...yt, url: e.target.value })} aria-label="YouTube link" data-testid={`${id}-yt-url`} />
          <input className="form-control form-control-sm" placeholder="Caption (optional)" value={yt.caption} onChange={(e) => setYt({ ...yt, caption: e.target.value })} aria-label="Video caption" />
          <button type="button" className="btn btn-sm btn-danger" onClick={addVideo} data-testid={`${id}-yt-add`}>Add</button>
        </div>
      )}
      <textarea ref={areaRef} id={id} className={`form-control ${error ? 'is-invalid' : ''}`} rows={f.rows || 10} value={text} onChange={(e) => onChange(e.target.value)} lang={f.lang} placeholder={f.placeholder} />
      <div className="form-text">
        Leave a blank line between paragraphs. Place the cursor where the photo / video should appear, then use the buttons above.
      </div>
      {media.length > 0 && (
        <div className="richtext-media" aria-label="Media inside this story">
          {media.map((m, i) => (
            <span key={i} className={`richtext-chip ${m.type === 'invalid' ? 'bad' : ''}`}>
              {m.type === 'image' && <><img src={m.src} alt="" /> Photo</>}
              {m.type === 'youtube' && <><img src={youtubeThumb(m.id)} alt="" /> Video</>}
              {m.type === 'invalid' && <><i className="bi bi-exclamation-triangle"></i> Invalid line</>}
            </span>
          ))}
        </div>
      )}
      <Feedback error={error} />
    </div>
  );
};

/** Image field: UPLOAD ONLY (no URL box). Compresses in the browser, stores in Neon, returns /api/media/:id. */
export const ImageUpload = ({ value, onChange, label = 'Image', id, required, error, help }) => {
  const { notify } = useAdmin();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadImageFile(file));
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
          <small className="text-muted">{help || 'JPG, PNG, WEBP or GIF · auto-compressed'}</small>
        </div>
      </div>
      <Feedback error={error} />
    </div>
  );
};

/** Paste a YouTube link → shows the video thumbnail instantly. */
export const YouTubeField = ({ value, onChange, id, label = 'YouTube video link', required, error }) => {
  const vid = parseYouTubeId(value);
  return (
    <div>
      <label className="form-label" htmlFor={id}>{label}{required && ' *'}</label>
      <input
        id={id}
        className={`form-control ${(value && !vid) || error ? 'is-invalid' : ''}`}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://www.youtube.com/watch?v=…  or  https://youtu.be/…"
      />
      {value && !vid && <div className="invalid-feedback">This doesn’t look like a YouTube video link.</div>}
      {!(value && !vid) && <Feedback error={error} />}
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
export const Field = ({ f, form, setField, ctx, error }) => {
  const id = `f-${f.key}`;
  const v = form[f.key];
  const set = (val) => setField(f.key, val);
  const invalid = error ? 'is-invalid' : '';
  switch (f.type) {
    case 'image':
      return <ImageUpload id={id} label={f.label} value={v} onChange={set} required={f.required} error={error} help={f.help} />;
    case 'youtube':
      return <YouTubeField id={id} label={f.label} value={v} onChange={set} required={f.required} error={error} />;
    case 'richtext':
      return <RichTextField f={f} value={v} onChange={set} error={error} />;
    case 'textarea':
      return (
        <div>
          <div className="d-flex justify-content-between align-items-end gap-2">
            <label className="form-label" htmlFor={id}>{f.label}{f.required && ' *'}</label>
            <Counter value={v} max={f.max} ideal={f.ideal} />
          </div>
          <textarea id={id} className={`form-control ${invalid}`} rows={f.rows || 3} value={v || ''} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} lang={f.lang} />
          {f.help && <div className="form-text">{f.help}</div>}
          <Feedback error={error} />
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
          <select id={id} className={`form-select ${invalid}`} value={v ?? ''} onChange={(e) => set(f.numeric ? (e.target.value ? Number(e.target.value) : null) : e.target.value)}>
            {f.placeholder !== false && <option value="">{f.placeholder || 'Select…'}</option>}
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {f.help && <div className="form-text">{f.help}</div>}
          <Feedback error={error} />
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
          <div className="d-flex justify-content-between align-items-end gap-2">
            <label className="form-label" htmlFor={id}>{f.label}{f.required && ' *'}</label>
            <Counter value={v} max={f.max} ideal={f.ideal} />
          </div>
          <input
            id={id}
            type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'datetime' ? 'datetime-local' : f.type === 'url' ? 'url' : f.type === 'email' ? 'email' : 'text'}
            className={`form-control ${invalid}`}
            value={v ?? ''}
            onChange={(e) => set(e.target.value)}
            placeholder={f.placeholder}
            lang={f.lang}
          />
          {f.help && <div className="form-text">{f.help}</div>}
          <Feedback error={error} />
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

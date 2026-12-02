import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import CrudPage from '../CrudPage';
import { useAdmin } from '../AdminContext';
import { useSite } from '../../context/SiteContext';
import { short, yes } from './options';

const QuotesAdmin = () => {
  const { notify } = useAdmin();
  const { refresh, quote } = useSite();
  const [settings, setSettings] = useState(null);

  const loadSettings = useCallback(() => api('/api/admin/settings', { admin: true }).then(setSettings).catch(() => {}), []);
  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveMode = async (body, msg) => {
    try {
      const s = await api('/api/admin/settings', { method: 'PUT', admin: true, body });
      setSettings(s);
      notify(msg);
      refresh();
    } catch (e) {
      notify(e.message, 'danger');
    }
  };

  return (
    <CrudPage
      resource="quotes"
      title="Daily Quotes – आज का विचार"
      icon="bi-chat-quote-fill"
      description="Quotes rotate automatically every day. Pin one to show it until you change it, or give a quote a specific date."
      createLabel="Add quote"
      onChanged={refresh}
      headerExtra={() =>
        settings && (
          <div className="quote-mode d-flex align-items-center gap-2 small">
            <span>Mode:</span>
            <span className={`badge ${settings.quoteMode === 'fixed' ? 'text-bg-warning' : 'text-bg-success'}`}>
              {settings.quoteMode === 'fixed' ? `Pinned (#${settings.fixedQuoteId})` : 'Auto-rotate daily'}
            </span>
            {settings.quoteMode === 'fixed' && (
              <button type="button" className="btn btn-sm btn-outline-success" onClick={() => saveMode({ quoteMode: 'auto', fixedQuoteId: null }, 'Daily rotation turned on')}>Use daily rotation</button>
            )}
          </div>
        )
      }
      rowActions={(r) => (
        <button type="button" className="btn btn-sm btn-outline-warning" title="Pin as today's quote" onClick={() => saveMode({ quoteMode: 'fixed', fixedQuoteId: r.id }, 'Quote pinned on homepage')}>
          <i className="bi bi-pin-angle-fill"></i>
        </button>
      )}
      defaults={{ text_hi: '', text_en: '', author_hi: '', author_en: '', show_on: '', is_active: true }}
      toPayload={(f) => ({ text_hi: f.text_hi, text_en: f.text_en, author_hi: f.author_hi, author_en: f.author_en, show_on: f.show_on || '', is_active: f.is_active })}
      fields={[
        { key: 'text_hi', label: 'Quote – Hindi', type: 'textarea', width: 'col-md-6', lang: 'hi' },
        { key: 'text_en', label: 'Quote – English', type: 'textarea', width: 'col-md-6', lang: 'en' },
        { key: 'author_hi', label: 'Author – Hindi', width: 'col-md-6' },
        { key: 'author_en', label: 'Author – English', width: 'col-md-6' },
        { key: 'show_on', label: 'Show on a specific date (optional)', type: 'date', width: 'col-md-6', help: 'Leave empty to include in daily rotation.' },
        { key: 'is_active', label: 'Active', type: 'bool', width: 'col-md-6' },
      ]}
      searchKeys={['text_hi', 'text_en', 'author_en', 'author_hi']}
      columns={[
        { label: 'Quote', render: (r) => (
          <div>
            {quote && quote.id === r.id && <span className="badge text-bg-danger me-1">Showing today</span>}
            <span className="fw-semibold">{short(r.text_en, 90)}</span>
            <div className="small text-muted">{short(r.text_hi, 90)}</div>
          </div>
        ) },
        { label: 'Author', render: (r) => <span className="small">{r.author_en || r.author_hi}</span> },
        { label: 'Date', render: (r) => <span className="small">{r.show_on || 'Rotation'}</span> },
        { label: 'Active', render: (r) => yes(r.is_active) },
      ]}
    />
  );
};

export default QuotesAdmin;

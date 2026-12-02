import React, { useEffect, useState } from 'react';
import { adminApi } from '../../api/client';
import CrudPage from '../CrudPage';
import { useSite } from '../../context/SiteContext';
import { short, yes } from './options';

const BreakingAdmin = () => {
  const [articles, setArticles] = useState([]);
  const { refresh } = useSite();
  useEffect(() => {
    adminApi.list('articles').then(setArticles).catch(() => {});
  }, []);
  const articleOptions = articles.map((a) => ({ value: a.id, label: short(a.title_en || a.title_hi, 90) }));
  return (
    <CrudPage
      resource="breaking"
      title="Breaking News Ticker"
      icon="bi-lightning-charge-fill"
      description="Items shown in the red Breaking News strip at the top of every page. Link each item to a story so readers can click through."
      createLabel="Add breaking news"
      ctx={{ articles }}
      onChanged={refresh}
      defaults={{ text_hi: '', text_en: '', article_id: null, link_url: '', is_active: true, sort_order: 0 }}
      derive={(form, key, ctx) => {
        if (key === 'article_id' && form.article_id) {
          const a = ctx.articles.find((x) => x.id === form.article_id);
          if (a) return { ...form, text_hi: form.text_hi || a.title_hi, text_en: form.text_en || a.title_en };
        }
        return form;
      }}
      toPayload={(f) => ({ text_hi: f.text_hi, text_en: f.text_en, article_id: f.article_id || null, link_url: f.link_url || '', is_active: f.is_active, sort_order: f.sort_order === '' ? 0 : f.sort_order })}
      fields={[
        { key: 'article_id', label: 'Open this news story when clicked (recommended)', type: 'select', numeric: true, options: articleOptions, placeholder: '— No linked story —' },
        { key: 'text_hi', label: 'Ticker text – Hindi', width: 'col-md-6', lang: 'hi' },
        { key: 'text_en', label: 'Ticker text – English', width: 'col-md-6', lang: 'en' },
        { key: 'link_url', label: 'Or custom link (optional)', width: 'col-md-6', placeholder: '/pithoragarh or https://…', showIf: (f) => !f.article_id },
        { key: 'sort_order', label: 'Order (smaller shows first)', type: 'number', width: 'col-md-3' },
        { key: 'is_active', label: 'Show in ticker', type: 'bool', width: 'col-md-3' },
      ]}
      searchKeys={['text_hi', 'text_en']}
      columns={[
        { label: 'Text', render: (r) => <div><div className="fw-semibold">{short(r.text_en, 90)}</div><div className="small text-muted">{short(r.text_hi, 90)}</div></div> },
        { label: 'Links to', render: (r) => <span className="small">{r.article_id ? short(articles.find((a) => a.id === r.article_id)?.title_en || `Story #${r.article_id}`, 50) : r.link_url || '—'}</span> },
        { label: 'Order', render: (r) => r.sort_order },
        { label: 'Active', render: (r, h) => (
          <button type="button" className="btn btn-sm p-0 border-0 bg-transparent" onClick={() => h.patch(r, { is_active: !r.is_active })} title="Toggle">{yes(r.is_active)}</button>
        ) },
      ]}
    />
  );
};

export default BreakingAdmin;

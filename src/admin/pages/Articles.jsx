import React from 'react';
import CrudPage from '../CrudPage';
import { toLocalInput } from '../fields';
import { categoryBySlug, districtBySlug } from '../../data/constants';
import { formatDate } from '../../utils/format';
import { allDistrictOptions, categoryOptions, short, thumb, ukDistrictOptions, yes } from './options';

const fields = [
  { section: 'Placement' },
  { key: 'category', label: 'Category / श्रेणी', type: 'select', options: categoryOptions, required: true, width: 'col-md-6' },
  { key: 'district', label: 'District (Uttarakhand) / जिला', type: 'select', options: ukDistrictOptions, required: true, width: 'col-md-6', showIf: (f) => f.category === 'uttarakhand' },
  { section: 'Headline & story (fill Hindi, English or both)' },
  { key: 'title_hi', label: 'Headline – Hindi / शीर्षक (हिंदी)', width: 'col-md-6', lang: 'hi', max: 300, validate: (v, f) => (!String(v || '').trim() && !String(f.title_en || '').trim() ? 'Write the headline in Hindi or English' : '') },
  { key: 'title_en', label: 'Headline – English', width: 'col-md-6', lang: 'en', max: 300 },
  { key: 'summary_hi', label: 'Summary – Hindi / सारांश', type: 'textarea', rows: 2, width: 'col-md-6', lang: 'hi', max: 600 },
  { key: 'summary_en', label: 'Summary – English', type: 'textarea', rows: 2, width: 'col-md-6', lang: 'en', max: 600 },
  { key: 'content_hi', label: 'Full story – Hindi / पूरी खबर', type: 'richtext', rows: 12, width: 'col-12', lang: 'hi' },
  { key: 'content_en', label: 'Full story – English', type: 'richtext', rows: 12, width: 'col-12', lang: 'en' },
  { section: 'Photo & details' },
  { key: 'image_url', label: 'Cover photo / फोटो', type: 'image', width: 'col-md-6', help: 'Also used as the share preview image on WhatsApp / Facebook. Landscape, at least 1200×630 is best.' },
  { key: 'author_hi', label: 'Author – Hindi / लेखक', width: 'col-md-3' },
  { key: 'author_en', label: 'Author – English', width: 'col-md-3' },
  { key: 'published_at', label: 'Publish date & time', type: 'datetime', width: 'col-md-6', required: true },
  { key: 'tags', label: 'Tags', type: 'tags', width: 'col-md-6' },
  { key: 'is_published', label: 'Published (visible on website)', type: 'bool', width: 'col-md-4' },
  { key: 'is_featured', label: 'Featured story (highlight)', type: 'bool', width: 'col-md-4' },
  { key: 'is_breaking', label: 'Breaking (used if ticker list is empty)', type: 'bool', width: 'col-md-4' },
  { section: 'SEO — Google, social share & AI search' },
  { key: 'slug', label: 'URL slug (auto from English headline if empty)', width: 'col-md-6', placeholder: 'e.g. pithoragarh-paragliding-festival', validate: (v) => (v && !/^[\p{L}\p{M}\p{N}-]+$/u.test(v) ? 'Use letters, numbers and hyphens only' : '') },
  { key: 'seo_title', label: 'Meta title (optional — headline is used if empty)', width: 'col-md-6', max: 120, ideal: [40, 65] },
  { key: 'seo_description', label: 'Meta description (optional — summary is used if empty)', type: 'textarea', rows: 2, max: 320, ideal: [120, 160] },
  { render: (f) => <SnippetPreview form={f} /> },
];

/** How the story will look in Google results / share previews. */
const SnippetPreview = ({ form }) => {
  const title = form.seo_title || form.title_hi || form.title_en || 'Headline';
  const desc = form.seo_description || form.summary_hi || form.summary_en || 'Summary of the story…';
  const slug = form.slug || 'auto-from-headline';
  return (
    <div className="snippet-preview" aria-label="Search result preview">
      <div className="small text-muted mb-1"><i className="bi bi-google me-1"></i>Search result preview</div>
      <div className="snippet-url">{window.location.host}/news/{slug}</div>
      <div className="snippet-title">{title.length > 65 ? `${title.slice(0, 64)}…` : title} | Soar Samachar</div>
      <div className="snippet-desc">{desc.length > 160 ? `${desc.slice(0, 159)}…` : desc}</div>
    </div>
  );
};

const ArticlesAdmin = () => (
  <CrudPage
    resource="articles"
    loadRow
    title="News Articles"
    icon="bi-newspaper"
    description="Publish, edit and delete news for every section (incl. Health, Culture, Temples and Other Tourist Places) and all 13 districts. Add photos or YouTube videos inside the story with the buttons above the story box."
    createLabel="Add news"
    serverFilters={[
      { key: 'category', label: 'Category', options: categoryOptions },
      { key: 'district', label: 'District', options: allDistrictOptions },
      { key: 'status', label: 'Status', options: [{ value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft' }] },
    ]}
    searchKeys={['title_hi', 'title_en', 'author_hi', 'author_en', 'slug']}
    defaults={() => ({
      category: 'uttarakhand', district: 'dehradun', title_hi: '', title_en: '', summary_hi: '', summary_en: '',
      content_hi: '', content_en: '', image_url: '', author_hi: 'सोर समाचार डेस्क', author_en: 'Soar Samachar Desk', tags: [], is_published: true,
      is_featured: false, is_breaking: false, published_at: toLocalInput(new Date().toISOString()), slug: '', seo_title: '', seo_description: '',
    })}
    toForm={(r) => ({ ...r, published_at: toLocalInput(r.published_at), tags: r.tags || [] })}
    toPayload={(f) => {
      const p = { ...f, tags: (f.tags || []).map((x) => x.trim()).filter(Boolean), published_at: f.published_at ? new Date(f.published_at).toISOString() : '' };
      ['id', 'views', 'created_at', 'updated_at'].forEach((k) => delete p[k]);
      return p;
    }}
    fields={fields}
    columns={[
      { label: 'Photo', width: 70, render: (r) => thumb(r.image_url) },
      { label: 'Headline', render: (r) => (
        <div>
          <div className="fw-semibold">{short(r.title_en || r.title_hi, 90)}</div>
          {r.title_en && r.title_hi && <div className="small text-muted">{short(r.title_hi, 90)}</div>}
          <a href={`/news/${r.slug}`} target="_blank" rel="noreferrer" className="small">/news/{short(r.slug, 40)}</a>
        </div>
      ) },
      { label: 'Section', render: (r) => (
        <span className="small">{categoryBySlug(r.category)?.en}{r.district && r.category === 'uttarakhand' ? ` · ${districtBySlug(r.district)?.en}` : ''}</span>
      ) },
      { label: 'Date', render: (r) => <span className="small text-nowrap">{formatDate(r.published_at, 'en')}</span> },
      { label: 'Live', render: (r) => yes(r.is_published) },
      { label: 'Top', render: (r, h) => (
        <button type="button" className={`btn btn-sm ${r.is_featured ? 'btn-warning' : 'btn-outline-secondary'}`} title="Toggle homepage top story" onClick={() => h.patch(r, { is_featured: !r.is_featured })}>
          <i className="bi bi-star-fill"></i>
        </button>
      ) },
      { label: 'Views', render: (r) => <span className="small">{r.views}</span> },
    ]}
  />
);

export default ArticlesAdmin;

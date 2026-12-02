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
  { key: 'title_hi', label: 'Headline – Hindi / शीर्षक (हिंदी)', width: 'col-md-6', lang: 'hi' },
  { key: 'title_en', label: 'Headline – English', width: 'col-md-6', lang: 'en' },
  { key: 'summary_hi', label: 'Summary – Hindi / सारांश', type: 'textarea', rows: 2, width: 'col-md-6', lang: 'hi' },
  { key: 'summary_en', label: 'Summary – English', type: 'textarea', rows: 2, width: 'col-md-6', lang: 'en' },
  { key: 'content_hi', label: 'Full story – Hindi / पूरी खबर', type: 'textarea', rows: 10, width: 'col-md-6', lang: 'hi', help: 'Leave a blank line between paragraphs.' },
  { key: 'content_en', label: 'Full story – English', type: 'textarea', rows: 10, width: 'col-md-6', lang: 'en', help: 'Leave a blank line between paragraphs.' },
  { section: 'Photo & details' },
  { key: 'image_url', label: 'Cover photo / फोटो', type: 'image', width: 'col-md-6' },
  { key: 'author_hi', label: 'Author – Hindi / लेखक', width: 'col-md-3' },
  { key: 'author_en', label: 'Author – English', width: 'col-md-3' },
  { key: 'published_at', label: 'Publish date & time', type: 'datetime', width: 'col-md-6' },
  { key: 'tags', label: 'Tags', type: 'tags', width: 'col-md-6' },
  { key: 'is_published', label: 'Published (visible on website)', type: 'bool', width: 'col-md-4' },
  { key: 'is_featured', label: 'Homepage top story (featured)', type: 'bool', width: 'col-md-4' },
  { key: 'is_breaking', label: 'Breaking (used if ticker list is empty)', type: 'bool', width: 'col-md-4' },
  { section: 'SEO' },
  { key: 'slug', label: 'URL slug (auto from English headline if empty)', width: 'col-md-6', placeholder: 'e.g. pithoragarh-paragliding-festival' },
  { key: 'seo_title', label: 'SEO title (optional)', width: 'col-md-6' },
  { key: 'seo_description', label: 'Meta description (optional, ~155 characters)', type: 'textarea', rows: 2 },
];

const ArticlesAdmin = () => (
  <CrudPage
    resource="articles"
    title="News Articles"
    icon="bi-newspaper"
    description="Publish, edit and delete news for every category and all 13 districts."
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

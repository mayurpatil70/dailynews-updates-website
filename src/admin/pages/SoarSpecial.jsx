import React, { useEffect, useState } from 'react';
import { adminApi } from '../../api/client';
import CrudPage from '../CrudPage';
import { useSite } from '../../context/SiteContext';
import { formatDate } from '../../utils/format';
import { youtubeThumb } from '../../utils/youtube';
import { short, thumb, yes } from './options';

const istToday = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

export const ShowsAdmin = () => {
  const { refresh } = useSite();
  return (
    <CrudPage
      resource="shows"
      title="Soar Special – Shows"
      icon="bi-collection-play-fill"
      description="Soar Special programmes. Add a new show, edit names, descriptions and cover images, or delete a show (delete its episodes first)."
      createLabel="Add show"
      onChanged={refresh}
      itemName={(r) => r.name_en || r.name_hi || r.slug}
      defaults={() => ({ name_hi: '', name_en: '', tagline_hi: '', tagline_en: '', description_hi: '', description_en: '', image_url: '', youtube_playlist_url: '', sort_order: 0, slug: '' })}
      toPayload={(f) => {
        const p = {
          name_hi: f.name_hi, name_en: f.name_en, tagline_hi: f.tagline_hi, tagline_en: f.tagline_en, description_hi: f.description_hi,
          description_en: f.description_en, image_url: f.image_url, youtube_playlist_url: f.youtube_playlist_url, sort_order: f.sort_order === '' ? 0 : f.sort_order,
        };
        if (!f.created_at && f.slug) p.slug = f.slug; // page address can only be chosen when the show is created
        return p;
      }}
      fields={[
        { key: 'name_hi', label: 'Show name – Hindi', width: 'col-md-6', required: true },
        { key: 'name_en', label: 'Show name – English', width: 'col-md-6', required: true },
        { key: 'tagline_hi', label: 'Tagline – Hindi', width: 'col-md-6' },
        { key: 'tagline_en', label: 'Tagline – English', width: 'col-md-6' },
        { key: 'description_hi', label: 'Description – Hindi', type: 'textarea', width: 'col-md-6' },
        { key: 'description_en', label: 'Description – English', type: 'textarea', width: 'col-md-6' },
        { key: 'image_url', label: 'Cover image', type: 'image', width: 'col-md-6' },
        { key: 'youtube_playlist_url', label: 'YouTube playlist link (optional)', type: 'url', width: 'col-md-6', placeholder: 'https://www.youtube.com/playlist?list=…', validate: (v) => (v && !/^https:\/\/(www\.|m\.)?youtube\.com\//i.test(v) ? 'Use a https://www.youtube.com/… link' : '') },
        { key: 'slug', label: 'Page address (optional, new shows only)', width: 'col-md-3', placeholder: 'auto from English name', showIf: (f) => !f.created_at, help: 'Letters, numbers and dashes. Example: pahad-ki-baat' },
        { key: 'sort_order', label: 'Order', type: 'number', width: 'col-md-3' },
      ]}
      columns={[
        { label: 'Cover', width: 70, render: (r) => thumb(r.image_url) },
        { label: 'Show', render: (r) => <div><div className="fw-semibold">{r.name_en}</div><div className="small text-muted">{r.name_hi}</div></div> },
        { label: 'Page', render: (r) => <a href={`/soar-special/${r.slug}`} target="_blank" rel="noreferrer" className="small">/soar-special/{r.slug}</a> },
        { label: 'Order', render: (r) => r.sort_order },
      ]}
    />
  );
};

export const EpisodesAdmin = () => {
  const [shows, setShows] = useState([]);
  useEffect(() => {
    adminApi.list('shows').then(setShows).catch(() => {});
  }, []);
  const showOptions = shows.map((s) => ({ value: s.slug, label: `${s.name_en} / ${s.name_hi}` }));
  const showName = (slug) => shows.find((s) => s.slug === slug)?.name_en || slug;
  return (
    <CrudPage
      resource="episodes"
      title="Soar Special – Episodes"
      icon="bi-play-btn-fill"
      description="Paste the YouTube link — the thumbnail is picked up automatically. Add the written story so video and article appear on the same episode page."
      createLabel="Add episode"
      searchKeys={['title_hi', 'title_en', 'show_slug']}
      defaults={() => ({
        show_slug: shows[0]?.slug || 'the-social-desk', youtube_url: '', title_hi: '', title_en: '', description_hi: '', description_en: '',
        article_hi: '', article_en: '', thumbnail_url: '', episode_number: '', episode_date: istToday(), is_published: true, slug: '',
      })}
      toPayload={(f) => {
        const p = { ...f, episode_number: f.episode_number === '' ? null : f.episode_number };
        ['id', 'youtube_id', 'created_at', 'updated_at'].forEach((k) => delete p[k]);
        return p;
      }}
      fields={[
        { key: 'show_slug', label: 'Show / कार्यक्रम', type: 'select', options: showOptions, required: true, width: 'col-md-6', placeholder: false },
        { key: 'episode_date', label: 'Episode date', type: 'date', width: 'col-md-3' },
        { key: 'episode_number', label: 'Episode no.', type: 'number', width: 'col-md-3' },
        { key: 'youtube_url', label: 'YouTube video link', type: 'youtube', required: true },
        { key: 'title_hi', label: 'Title – Hindi', width: 'col-md-6', lang: 'hi' },
        { key: 'title_en', label: 'Title – English', width: 'col-md-6', lang: 'en' },
        { key: 'description_hi', label: 'Short description – Hindi', type: 'textarea', rows: 2, width: 'col-md-6', lang: 'hi' },
        { key: 'description_en', label: 'Short description – English', type: 'textarea', rows: 2, width: 'col-md-6', lang: 'en' },
        { key: 'article_hi', label: 'Written story / article – Hindi', type: 'textarea', rows: 8, width: 'col-md-6', lang: 'hi' },
        { key: 'article_en', label: 'Written story / article – English', type: 'textarea', rows: 8, width: 'col-md-6', lang: 'en' },
        { key: 'thumbnail_url', label: 'Custom thumbnail (optional — YouTube thumbnail is used by default)', type: 'image', width: 'col-md-6' },
        { key: 'slug', label: 'URL slug (optional)', width: 'col-md-6' },
        { key: 'is_published', label: 'Published', type: 'bool' },
      ]}
      columns={[
        { label: 'Thumbnail', width: 90, render: (r) => thumb(r.thumbnail_url || youtubeThumb(r.youtube_id)) },
        { label: 'Episode', render: (r) => (
          <div>
            <div className="fw-semibold">{short(r.title_en || r.title_hi, 80)}</div>
            <a href={`/soar-special/${r.show_slug}/${r.slug}`} target="_blank" rel="noreferrer" className="small">View page</a>
            {' · '}
            <a href={r.youtube_url} target="_blank" rel="noreferrer" className="small">YouTube</a>
          </div>
        ) },
        { label: 'Show', render: (r) => <span className="small">{showName(r.show_slug)}</span> },
        { label: 'Date', render: (r) => <span className="small text-nowrap">{formatDate(r.episode_date, 'en')}</span> },
        { label: 'Live', render: (r) => yes(r.is_published) },
      ]}
    />
  );
};

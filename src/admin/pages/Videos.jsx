import React from 'react';
import CrudPage from '../CrudPage';
import { youtubeThumb } from '../../utils/youtube';
import { short, thumb, yes } from './options';

const VideosAdmin = () => (
  <CrudPage
    resource="videos"
    title="YouTube Videos"
    icon="bi-youtube"
    description="Paste any YouTube link. The card on the homepage shows that video's thumbnail and opens the video on YouTube. (Videos from your channel can also appear automatically — set the Channel ID in Site Settings.)"
    createLabel="Add YouTube video"
    defaults={{ youtube_url: '', title_hi: '', title_en: '', thumbnail_url: '', is_active: true, sort_order: 0 }}
    toPayload={(f) => ({ youtube_url: f.youtube_url, title_hi: f.title_hi, title_en: f.title_en, thumbnail_url: f.thumbnail_url, is_active: f.is_active, sort_order: f.sort_order === '' ? 0 : f.sort_order })}
    fields={[
      { key: 'youtube_url', label: 'YouTube video link', type: 'youtube', required: true },
      { key: 'title_hi', label: 'Title – Hindi', width: 'col-md-6', lang: 'hi' },
      { key: 'title_en', label: 'Title – English', width: 'col-md-6', lang: 'en' },
      { key: 'thumbnail_url', label: 'Custom thumbnail (optional)', type: 'image', width: 'col-md-6' },
      { key: 'sort_order', label: 'Order', type: 'number', width: 'col-md-3' },
      { key: 'is_active', label: 'Show on website', type: 'bool', width: 'col-md-3' },
    ]}
    searchKeys={['title_hi', 'title_en', 'youtube_url']}
    columns={[
      { label: 'Thumbnail', width: 90, render: (r) => thumb(r.thumbnail_url || youtubeThumb(r.youtube_id)) },
      { label: 'Video', render: (r) => <div><div className="fw-semibold">{short(r.title_en || r.title_hi || r.youtube_url, 80)}</div><a href={r.youtube_url} target="_blank" rel="noreferrer" className="small">{short(r.youtube_url, 50)}</a></div> },
      { label: 'Order', render: (r) => r.sort_order },
      { label: 'Active', render: (r, h) => <button type="button" className="btn btn-sm p-0 border-0 bg-transparent" onClick={() => h.patch(r, { is_active: !r.is_active })}>{yes(r.is_active)}</button> },
    ]}
  />
);

export default VideosAdmin;

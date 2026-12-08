import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useAdmin } from '../AdminContext';
import { categoryBySlug } from '../../data/constants';
import { short } from './options';

const fmt = (n) => Number(n || 0).toLocaleString('en-IN');
const dayLabel = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const Bars = ({ series }) => {
  const max = Math.max(1, ...series.map((d) => d.views));
  return (
    <div className="an-chart" role="img" aria-label="Page views per day">
      {series.map((d) => (
        <div key={d.day} className="an-bar-col" title={`${dayLabel(d.day)}: ${d.views} views · ${d.visitors} visitors`}>
          <div className="an-bar" style={{ height: `${(d.views / max) * 100}%` }}>
            <div className="an-bar-in" style={{ height: `${d.views ? (d.visitors / d.views) * 100 : 0}%` }}></div>
          </div>
        </div>
      ))}
    </div>
  );
};

const Share = ({ rows, label }) => {
  const total = rows.reduce((a, r) => a + r.n, 0) || 1;
  return (
    <div className="admin-card h-100">
      <h2 className="admin-card-title">{label}</h2>
      {!rows.length && <p className="text-muted small mb-0">No data yet.</p>}
      {rows.map((r) => (
        <div key={r.value} className="an-share">
          <div className="d-flex justify-content-between small"><span className="text-capitalize">{r.value}</span><span>{fmt(r.n)} · {Math.round((r.n / total) * 100)}%</span></div>
          <div className="progress" style={{ height: 6 }}><div className="progress-bar bg-danger" style={{ width: `${(r.n / total) * 100}%` }}></div></div>
        </div>
      ))}
    </div>
  );
};

/** Built-in, privacy-friendly analytics (no cookies): page views, unique visitors, top pages, sources, devices. */
const AnalyticsAdmin = () => {
  const { notify } = useAdmin();
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  useEffect(() => {
    setD(null);
    api(`/api/admin/analytics?days=${days}`, { admin: true }).then(setD).catch((e) => notify(e.message, 'danger'));
  }, [days, notify]);
  const todayRow = d && d.series[d.series.length - 1];
  return (
    <div className="admin-page" data-testid="admin-analytics">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-title"><i className="bi bi-graph-up-arrow me-2"></i>Analytics</h1>
          <p className="text-muted small mb-0">Anonymous visitor statistics from the website (bots excluded, no cookies, no IP addresses stored).</p>
        </div>
        <div className="btn-group" role="group" aria-label="Period">
          {[7, 30, 90].map((n) => (
            <button key={n} type="button" className={`btn btn-sm ${days === n ? 'btn-danger' : 'btn-outline-secondary'}`} onClick={() => setDays(n)}>{n} days</button>
          ))}
        </div>
      </div>
      {!d && <div className="p-4"><span className="spinner-border spinner-border-sm text-danger me-2"></span>Loading…</div>}
      {d && (
        <>
          <div className="stat-grid">
            <div className="stat-card"><span className="stat-icon text-bg-danger"><i className="bi bi-eye-fill"></i></span><span><span className="stat-value">{fmt(todayRow.views)}</span><span className="stat-label">Page views today</span><span className="stat-sub">{fmt(todayRow.visitors)} visitors today</span></span></div>
            <div className="stat-card"><span className="stat-icon text-bg-primary"><i className="bi bi-bar-chart-fill"></i></span><span><span className="stat-value">{fmt(d.totals.views)}</span><span className="stat-label">Page views · {days} days</span><span className="stat-sub">≈ {fmt(Math.round(d.totals.views / days))} per day</span></span></div>
            <div className="stat-card"><span className="stat-icon text-bg-success"><i className="bi bi-people-fill"></i></span><span><span className="stat-value">{fmt(d.totals.visitors)}</span><span className="stat-label">Visitors · {days} days</span><span className="stat-sub">unique per day, summed</span></span></div>
            <div className="stat-card"><span className="stat-icon text-bg-warning"><i className="bi bi-hand-index-thumb-fill"></i></span><span><span className="stat-value">{fmt(d.ads.reduce((a, x) => a + x.clicks, 0))}</span><span className="stat-label">Ad clicks (all time)</span></span></div>
          </div>

          <div className="admin-card mt-3">
            <h2 className="admin-card-title">Daily page views <small className="text-muted fw-normal">(dark = unique visitors)</small></h2>
            <Bars series={d.series} />
            <div className="d-flex justify-content-between small text-muted mt-1"><span>{dayLabel(d.series[0].day)}</span><span>{dayLabel(d.today)}</span></div>
          </div>

          <div className="row g-3 mt-0">
            <div className="col-lg-6">
              <div className="admin-card h-100">
                <h2 className="admin-card-title">Top pages</h2>
                <table className="table table-sm mb-0">
                  <thead><tr><th>Page</th><th className="text-end">Views</th><th className="text-end">Visitors</th></tr></thead>
                  <tbody>
                    {d.pages.map((p) => (
                      <tr key={p.path}><td className="small"><a href={p.path} target="_blank" rel="noreferrer">{short(decodeURIComponent(p.path), 60)}</a></td><td className="text-end">{fmt(p.views)}</td><td className="text-end">{fmt(p.visitors)}</td></tr>
                    ))}
                    {!d.pages.length && <tr><td colSpan="3" className="text-muted small">No visits recorded yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="admin-card h-100">
                <h2 className="admin-card-title">Most read stories (all time)</h2>
                <table className="table table-sm mb-0">
                  <tbody>
                    {d.articles.map((a) => (
                      <tr key={a.id}><td className="small"><a href={`/news/${a.slug}`} target="_blank" rel="noreferrer">{short(a.title_hi || a.title_en, 70)}</a><div className="text-muted">{categoryBySlug(a.category)?.en}</div></td><td className="text-end">{fmt(a.views)}</td></tr>
                    ))}
                    {!d.articles.length && <tr><td className="text-muted small">No stories yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="col-md-6"><Share rows={d.sources} label="Where visitors come from" /></div>
            <div className="col-md-6"><Share rows={d.devices} label="Devices" /></div>
            <div className="col-12">
              <div className="admin-card">
                <h2 className="admin-card-title">Advertisement clicks</h2>
                <table className="table table-sm mb-0">
                  <tbody>
                    {d.ads.map((a) => <tr key={a.id}><td className="small">{a.title_en || a.title_hi || a.advertiser || `Ad #${a.id}`} {!a.is_active && <span className="badge text-bg-light border">inactive</span>}</td><td className="text-end">{fmt(a.clicks)}</td></tr>)}
                    {!d.ads.length && <tr><td className="text-muted small">No advertisements yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AnalyticsAdmin;

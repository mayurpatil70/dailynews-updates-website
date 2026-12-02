import { BLOOD_GROUPS, CATEGORIES, DISTRICTS, UTTARAKHAND_DISTRICTS } from '../../data/constants';

export const categoryOptions = CATEGORIES.map((c) => ({ value: c.slug, label: `${c.en} / ${c.hi}` }));
export const ukDistrictOptions = UTTARAKHAND_DISTRICTS.map((d) => ({ value: d.slug, label: `${d.en} / ${d.hi}` }));
export const allDistrictOptions = DISTRICTS.map((d) => ({ value: d.slug, label: `${d.en} / ${d.hi}` }));
export const bloodGroupOptions = BLOOD_GROUPS.map((g) => ({ value: g.code, label: g.code }));
export const yes = (b) => (b ? <span className="badge text-bg-success">Yes</span> : <span className="badge text-bg-light text-muted border">No</span>);
export const thumb = (src) => (src ? <img src={src} alt="" className="admin-thumb" loading="lazy" /> : <span className="admin-thumb empty"><i className="bi bi-image"></i></span>);
export const short = (s, n = 70) => (s && s.length > n ? `${s.slice(0, n)}…` : s || '');

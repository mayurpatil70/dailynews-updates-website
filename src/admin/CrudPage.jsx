import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../api/client';
import { useAdmin } from './AdminContext';
import { Field, validateFields } from './fields';

/**
 * Generic list + editor for one admin resource.
 * Every save goes to the API (Neon) and the list is re-fetched afterwards, so what you see is what was saved.
 */
const CrudPage = ({
  resource,
  title,
  icon,
  description,
  columns,
  fields,
  defaults = {},
  serverFilters = [],
  searchKeys = [],
  toForm = (row) => ({ ...row }),
  toPayload = (form) => form,
  rowActions,
  canCreate = true,
  canDelete = true,
  headerExtra,
  ctx = {},
  createLabel = 'Add new',
  onChanged,
  derive,
  validate,
  loadRow = false, // fetch the full row before editing (when the list endpoint returns a summary)
  itemName = (row) => row.title_en || row.title_hi || row.name_en || row.text_en || row.text_hi || row.full_name || `#${row.id}`,
}) => {
  const { notify } = useAdmin();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({});
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // { id|null, form }
  const [saving, setSaving] = useState(false);
  const [busyRow, setBusyRow] = useState(null);
  const [errors, setErrors] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await adminApi.list(resource, filters));
    } catch (e) {
      notify(e.message, 'danger');
    } finally {
      setLoading(false);
    }
  }, [resource, filters, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || !searchKeys.length) return rows;
    return rows.filter((r) => searchKeys.some((k) => String(r[k] || '').toLowerCase().includes(q)));
  }, [rows, search, searchKeys]);

  const openNew = () => {
    setErrors({});
    setEditing({ id: null, form: typeof defaults === 'function' ? defaults() : { ...defaults } });
  };
  const openEdit = async (row) => {
    setErrors({});
    const id = row.id ?? row.slug;
    if (!loadRow) {
      setEditing({ id, form: toForm(row) });
      return;
    }
    setBusyRow(id);
    try {
      setEditing({ id, form: toForm(await adminApi.get(resource, id)) });
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusyRow(null);
    }
  };

  const setField = (key, value) => {
    setErrors((errs) => {
      if (!errs[key] && !errs._form) return errs;
      const next = { ...errs };
      delete next[key];
      delete next._form;
      return next;
    });
    setEditing((ed) => {
      let form = { ...ed.form, [key]: value };
      if (derive) form = derive(form, key, ctx) || form;
      return { ...ed, form };
    });
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = { ...validateFields(fields, editing.form), ...(validate ? validate(editing.form) || {} : {}) };
    setErrors(errs);
    if (Object.keys(errs).length) {
      notify(`Please fix ${Object.keys(errs).length} highlighted field(s) before saving.`, 'danger');
      requestAnimationFrame(() => {
        const el = document.querySelector('.admin-modal .is-invalid, .admin-modal .invalid-feedback');
        if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
      return;
    }
    setSaving(true);
    try {
      const payload = toPayload(editing.form);
      const saved = editing.id === null ? await adminApi.create(resource, payload) : await adminApi.update(resource, editing.id, payload);
      notify(editing.id === null ? 'Created and saved to database ✓' : 'Changes saved to database ✓');
      setEditing(null);
      await load();
      if (onChanged) onChanged(saved);
    } catch (err) {
      const extra = err.details ? ` (${Object.values(err.details).join('; ')})` : '';
      if (err.details && typeof err.details === 'object') setErrors(err.details);
      notify(`${err.message}${extra}`, 'danger');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete “${itemName(row)}”? This cannot be undone.`)) return;
    setBusyRow(row.id ?? row.slug);
    try {
      await adminApi.remove(resource, row.id ?? row.slug);
      notify('Deleted');
      await load();
      if (onChanged) onChanged(null);
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusyRow(null);
    }
  };

  /** quick update of a few fields (toggles, approve/reject …) */
  const patch = async (row, body, msg = 'Updated ✓') => {
    setBusyRow(row.id ?? row.slug);
    try {
      await adminApi.update(resource, row.id ?? row.slug, body);
      notify(msg);
      await load();
      if (onChanged) onChanged(null);
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusyRow(null);
    }
  };

  const helpers = { patch, remove, openEdit, reload: load, busyRow };

  return (
    <div className="admin-page" data-testid={`admin-${resource}`}>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-title"><i className={`bi ${icon} me-2`}></i>{title}</h1>
          {description && <p className="text-muted mb-0 small">{description}</p>}
        </div>
        <div className="d-flex flex-wrap gap-2">
          {headerExtra && headerExtra(helpers)}
          {canCreate && (
            <button type="button" className="btn btn-danger" onClick={openNew} data-testid="crud-new">
              <i className="bi bi-plus-lg me-1"></i>{createLabel}
            </button>
          )}
        </div>
      </div>

      <div className="admin-filters">
        {searchKeys.length > 0 && (
          <input className="form-control form-control-sm" style={{ maxWidth: 260 }} placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search" />
        )}
        {serverFilters.map((f) => (
          <select key={f.key} className="form-select form-select-sm" style={{ maxWidth: 200 }} value={filters[f.key] || ''} onChange={(e) => setFilters((x) => ({ ...x, [f.key]: e.target.value }))} aria-label={f.label}>
            <option value="">{f.label}: All</option>
            {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ))}
        <span className="text-muted small ms-auto">{visible.length} item(s)</span>
      </div>

      <div className="admin-table-wrap">
        <table className="table table-hover align-middle admin-table mb-0">
          <thead>
            <tr>
              {columns.map((c) => <th key={c.label} style={c.width ? { width: c.width } : undefined}>{c.label}</th>)}
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={columns.length + 1} className="text-center py-4"><span className="spinner-border spinner-border-sm text-danger me-2"></span>Loading…</td></tr>
            )}
            {!loading && !visible.length && (
              <tr><td colSpan={columns.length + 1} className="text-center text-muted py-4">Nothing here yet.</td></tr>
            )}
            {!loading && visible.map((row) => (
              <tr key={row.id ?? row.slug} className={busyRow === (row.id ?? row.slug) ? 'opacity-50' : ''}>
                {columns.map((c) => <td key={c.label}>{c.render(row, helpers)}</td>)}
                <td className="text-end text-nowrap">
                  {rowActions && rowActions(row, helpers)}
                  <button type="button" className="btn btn-sm btn-outline-primary ms-1" onClick={() => openEdit(row)} title="Edit" aria-label={`Edit ${itemName(row)}`}>
                    <i className="bi bi-pencil-square"></i>
                  </button>
                  {canDelete && (
                    <button type="button" className="btn btn-sm btn-outline-danger ms-1" onClick={() => remove(row)} title="Delete" aria-label={`Delete ${itemName(row)}`}>
                      <i className="bi bi-trash"></i>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="admin-modal" role="dialog" aria-modal="true" aria-label={editing.id === null ? createLabel : 'Edit'}>
          <form className="admin-modal-card" onSubmit={save} noValidate data-testid="crud-form">
            <div className="admin-modal-head">
              <h2 className="h5 mb-0">{editing.id === null ? createLabel : `Edit: ${itemName(editing.form)}`}</h2>
              <button type="button" className="btn-close" aria-label="Close" onClick={() => setEditing(null)}></button>
            </div>
            <div className="admin-modal-body">
              <div className="row g-3">
                {fields.map((f, i) => {
                  if (f.section) return <div key={`s${i}`} className="col-12"><h3 className="admin-form-section">{f.section}</h3></div>;
                  if (f.render) return <div key={`r${i}`} className={f.width || 'col-12'}>{f.render(editing.form, errors)}</div>;
                  if (f.showIf && !f.showIf(editing.form)) return null;
                  return (
                    <div key={f.key} className={f.width || 'col-12'}>
                      <Field f={f} form={editing.form} setField={setField} ctx={ctx} error={errors[f.key]} />
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="admin-modal-foot">
              <button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-danger" disabled={saving} data-testid="crud-save">
                {saving ? <><span className="spinner-border spinner-border-sm me-1"></span>Saving…</> : <><i className="bi bi-check2-circle me-1"></i>Save</>}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default CrudPage;

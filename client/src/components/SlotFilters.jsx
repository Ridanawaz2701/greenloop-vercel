import Field from './Field.jsx';

export default function SlotFilters({ filters, onChange, onReset, meta }) {
  const set = (k) => (e) => onChange({ ...filters, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <form className="card filters" role="search" aria-label="Filter pickup slots" onSubmit={(e) => e.preventDefault()}>
      <Field id="f-q" label="Search">
        <input id="f-q" type="search" placeholder="e.g. Saddar, glass" value={filters.q} onChange={set('q')} />
      </Field>
      <Field id="f-zone" label="Zone">
        <select id="f-zone" value={filters.zone} onChange={set('zone')}>
          <option value="">All zones</option>
          {meta?.zones.map((z) => <option key={z}>{z}</option>)}
        </select>
      </Field>
      <Field id="f-material" label="Material accepted">
        <select id="f-material" value={filters.material} onChange={set('material')}>
          <option value="">Any material</option>
          {meta && Object.entries(meta.materials).map(([c, m]) => <option key={c} value={c}>{m.label}</option>)}
        </select>
      </Field>
      <Field id="f-day" label="Day">
        <select id="f-day" value={filters.day} onChange={set('day')}>
          <option value="">Any day</option>
          {meta?.days.map((d) => <option key={d}>{d}</option>)}
        </select>
      </Field>
      <label className="check inline">
        <input type="checkbox" checked={filters.available} onChange={set('available')} />
        <span>Only slots with space</span>
      </label>
      <button type="button" className="btn btn-outline" onClick={onReset}>Reset filters</button>
    </form>
  );
}

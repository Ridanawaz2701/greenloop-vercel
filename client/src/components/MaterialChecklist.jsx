import MaterialIcon from './MaterialIcon.jsx';

/** Checkbox group for materials. `accepted` (optional) disables the ones a slot does not take. */
export default function MaterialChecklist({ legend, materials = {}, value, onChange, accepted, error, idPrefix = 'mat' }) {
  const toggle = (code) => onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);
  return (
    <fieldset className={`checks ${error ? 'has-error' : ''}`} aria-describedby={error ? `${idPrefix}-err` : undefined}>
      <legend>{legend}</legend>
      <div className="check-grid">
        {Object.entries(materials).map(([code, m]) => {
          const blocked = accepted && !accepted.includes(code);
          return (
            <label key={code} className={`check ${blocked ? 'is-disabled' : ''}`}>
              <input type="checkbox" checked={value.includes(code)} disabled={blocked} onChange={() => toggle(code)} />
              <MaterialIcon code={code} />
              <span>{m.label}{blocked && <small> not accepted</small>}</span>
            </label>
          );
        })}
      </div>
      {error && <p className="field-error" id={`${idPrefix}-err`}>{error}</p>}
    </fieldset>
  );
}

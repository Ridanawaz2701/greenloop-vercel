import MaterialIcon from './MaterialIcon.jsx';

/** List of materials with their icons, used wherever a slot or request shows what it takes. */
export default function MaterialTags({ codes, materials, label }) {
  return (
    <ul className="tags" aria-label={label}>
      {codes.map((m) => <li key={m} className="tag"><MaterialIcon code={m} />{materials?.[m]?.label ?? m}</li>)}
    </ul>
  );
}

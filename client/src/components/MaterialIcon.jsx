/** One small picture per material, drawn in white on the material's own colour (see .mi-* in styles.css). */
const SHAPES = {
  paper: <><path d="M6 3h8l4 4v14H6z" /><path className="cut" d="M9 11h6M9 14.5h6M9 18h4" /></>,
  cardboard: <><path d="M3 8l3-4h12l3 4v12H3z" /><path className="cut" d="M3 8.5h18M12 4v8" /></>,
  plastic: <path d="M10 2h4v3l2.5 4v11a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V9L10 5z" />,
  glass: <><path d="M8 3h8v3h-8zM7 7.5h10a2 2 0 0 1 1 1.8V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9.3a2 2 0 0 1 1-1.8z" /><path className="cut" d="M9 12h6v5H9z" /></>,
  metal: <><path d="M7 3h10l1.5 2.5v13L17 21H7l-1.5-2.5v-13z" /><path className="cut" d="M5.5 7.5h13M5.5 16.5h13" /></>,
  ewaste: <path d="M8 2h2.4v5h3.2V2H16v5h2v5a6 6 0 0 1-4.8 5.9V22h-2.4v-4.1A6 6 0 0 1 6 12V7h2z" />,
};

export default function MaterialIcon({ code }) {
  if (!SHAPES[code]) return null;
  return <span className={`mi mi-${code}`} aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">{SHAPES[code]}</svg></span>;
}

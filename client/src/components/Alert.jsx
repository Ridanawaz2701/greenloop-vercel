export default function Alert({ kind = 'error', title, children, onClose }) {
  if (!title && !children) return null;
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <div>
        {title && <strong>{title}</strong>}
        {children && <div>{children}</div>}
      </div>
      {onClose && <button type="button" className="toast-x" onClick={onClose} aria-label="Dismiss">×</button>}
    </div>
  );
}

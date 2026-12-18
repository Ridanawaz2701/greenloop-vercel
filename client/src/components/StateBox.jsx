/** One component for the three non-happy states: loading, empty and error. */
export default function StateBox({ kind = 'empty', title, message, action }) {
  const isError = kind === 'error';
  return (
    <div className={`state state-${kind}`} role={isError ? 'alert' : 'status'} aria-live={isError ? 'assertive' : 'polite'}>
      {kind === 'loading' && <span className="spinner" aria-hidden="true" />}
      {title && <h3>{title}</h3>}
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function RetryButton({ onClick, children = 'Try again' }) {
  return <button type="button" className="btn btn-outline" onClick={onClick}>{children}</button>;
}

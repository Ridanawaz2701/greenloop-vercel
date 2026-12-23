import { Street, Truck } from './Street.jsx';

/** Log in and sign up share this frame: the form next to the street scene. */
export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <div className="auth-scene">
        <p>You sort it.<br />We collect it.</p>
        <div className="auth-street" aria-hidden="true"><Street /><Truck /></div>
      </div>
      {children}
    </div>
  );
}

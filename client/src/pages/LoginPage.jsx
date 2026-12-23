import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Alert from '../components/Alert.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import Field, { aria } from '../components/Field.jsx';

const SHOW_DEMO = import.meta.env.VITE_DEMO_HINT !== 'false';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const from = location.state?.from || '/';

  if (user) return <Navigate to={from} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErrors({}); setFormError('');
    try {
      const u = await login(form);
      toast.show(`Welcome back, ${u.name.split(' ')[0]}.`);
      navigate(u.role === 'coordinator' && from === '/' ? '/coordinator' : from, { replace: true });
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.status === 422 ? 'Please fix the highlighted problems.' : err.message);
    } finally { setBusy(false); }
  }

  return (
    <AuthLayout>
      <form className="auth-card" onSubmit={submit} noValidate>
        <h1>Log in</h1>
        {location.state?.needLogin && <Alert kind="info" title="Please log in to continue." />}
        <Alert title={formError} />
        <Field id="email" label="Email" error={errors.email}>
          <input {...aria('email', errors.email)} type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field id="password" label="Password" error={errors.password}>
          <input {...aria('password', errors.password)} type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="muted center">New to GreenLoop? <Link to="/register" state={location.state}>Create an account</Link></p>
        {SHOW_DEMO && (
          <details className="demo-hint">
            <summary>Demo accounts</summary>
            <p>Fictional accounts from the seed data (password <code>Demo@12345</code>):</p>
            <ul>
              <li><button type="button" className="link-btn" onClick={() => setForm({ email: 'ayesha@greenloop.test', password: 'Demo@12345' })}>ayesha@greenloop.test</button> resident</li>
              <li><button type="button" className="link-btn" onClick={() => setForm({ email: 'coordinator@greenloop.test', password: 'Demo@12345' })}>coordinator@greenloop.test</button> coordinator</li>
            </ul>
          </details>
        )}
      </form>
    </AuthLayout>
  );
}

import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Alert from '../components/Alert.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import Field, { aria } from '../components/Field.jsx';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const from = location.state?.from || '/';

  if (user) return <Navigate to={from} replace />;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErrors({}); setFormError('');
    try {
      const u = await register(form);
      toast.show(`Account created. Welcome, ${u.name.split(' ')[0]}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.status === 422 || err.status === 409 ? 'Please fix the highlighted problems.' : err.message);
    } finally { setBusy(false); }
  }

  return (
    <AuthLayout>
      <form className="auth-card" onSubmit={submit} noValidate>
        <h1>Create an account</h1>
        <p className="muted">Resident accounts can request pickups and track them. Coordinator accounts are created by the GreenLoop team.</p>
        <Alert title={formError} />
        <Field id="name" label="Full name" error={errors.name}>
          <input {...aria('name', errors.name)} autoComplete="name" value={form.name} onChange={set('name')} maxLength={60} />
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          <input {...aria('email', errors.email)} type="email" autoComplete="username" value={form.email} onChange={set('email')} />
        </Field>
        <Field id="password" label="Password" hint="At least 8 characters, with a letter and a number." error={errors.password}>
          <input {...aria('password', errors.password, true)} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
        </Field>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
        <p className="muted center">Already registered? <Link to="/login" state={location.state}>Log in</Link></p>
      </form>
    </AuthLayout>
  );
}

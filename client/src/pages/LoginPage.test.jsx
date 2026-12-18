import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import LoginPage from './LoginPage.jsx';

const json = (status, body) => Promise.resolve({ status, ok: status < 400, json: () => Promise.resolve(body) });

function setup() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider><ToastProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<p>Home</p>} />
          <Route path="/coordinator" element={<p>Coordinator area</p>} />
        </Routes>
      </ToastProvider></AuthProvider>
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the server message and keeps the user on the page after a failed login', async () => {
    fetch.mockImplementation((url) => (url === '/api/auth/me'
      ? json(401, { ok: false, message: 'Please log in to continue.' })
      : json(401, { ok: false, message: 'Invalid email or password.', errors: {} })));
    setup();
    await userEvent.type(await screen.findByLabelText('Email'), 'ayesha@greenloop.test');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-pass');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(screen.queryByText('Home')).not.toBeInTheDocument();
  });

  it('shows field errors from a 422 answer next to the inputs', async () => {
    fetch.mockImplementation((url) => (url === '/api/auth/me'
      ? json(401, { ok: false })
      : json(422, { ok: false, message: 'Please fix the highlighted problems.', errors: { email: 'Enter your email.' } })));
    setup();
    await userEvent.click(await screen.findByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Enter your email.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  it('sends a coordinator to the dashboard after a successful login', async () => {
    fetch.mockImplementation((url) => (url === '/api/auth/me'
      ? json(401, { ok: false })
      : json(200, { ok: true, user: { id: '1', name: 'Hamza Raza', email: 'coordinator@greenloop.test', role: 'coordinator' } })));
    setup();
    await userEvent.type(await screen.findByLabelText('Email'), 'coordinator@greenloop.test');
    await userEvent.type(screen.getByLabelText('Password'), 'Demo@12345');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(screen.getByText('Coordinator area')).toBeInTheDocument());
    const call = fetch.mock.calls.find(([u]) => u === '/api/auth/login');
    expect(call[1].method).toBe('POST');
    expect(call[1].credentials).toBe('same-origin');
  });
});

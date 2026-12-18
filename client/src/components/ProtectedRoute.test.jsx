import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProtectedRoute from './ProtectedRoute.jsx';

const auth = vi.hoisted(() => ({ value: { user: null, loading: false } }));
vi.mock('../context/AuthContext.jsx', () => ({ useAuth: () => auth.value }));

function renderAt(path, roles) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/secret" element={<ProtectedRoute roles={roles}><p>Secret content</p></ProtectedRoute>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => { auth.value = { user: null, loading: false }; });

  it('shows a loading state while the session is being checked', () => {
    auth.value = { user: null, loading: true };
    renderAt('/secret');
    expect(screen.getByRole('status')).toHaveTextContent(/checking your session/i);
    expect(screen.queryByText('Secret content')).not.toBeInTheDocument();
  });

  it('sends anonymous visitors to the login page', () => {
    renderAt('/secret', ['resident']);
    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Secret content')).not.toBeInTheDocument();
  });

  it('shows the page to an allowed role', () => {
    auth.value = { user: { name: 'Ayesha Khan', role: 'resident' }, loading: false };
    renderAt('/secret', ['resident']);
    expect(screen.getByText('Secret content')).toBeInTheDocument();
  });

  it('shows a 403 message (not the page) to the wrong role', () => {
    auth.value = { user: { name: 'Ayesha Khan', role: 'resident' }, loading: false };
    renderAt('/secret', ['coordinator']);
    expect(screen.getByRole('alert')).toHaveTextContent(/403/);
    expect(screen.getByRole('alert')).toHaveTextContent(/coordinator/);
    expect(screen.queryByText('Secret content')).not.toBeInTheDocument();
  });
});

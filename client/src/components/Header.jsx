import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function Header() {
  const { user, logout, isCoordinator } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const close = () => setOpen(false);

  async function onLogout() {
    close();
    await logout();
    toast.show('You are logged out.');
    navigate('/');
  }

  return (
    <header className="site-header">
      <div className="container header-row">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-name"><span aria-hidden="true">♻</span> GreenLoop</span>
          <span className="brand-sub">Recycling Pickup Coordinator</span>
        </Link>
        <button type="button" className="menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((o) => !o)}>
          {open ? 'Close' : 'Menu'}
        </button>
        <nav id="main-nav" className={`nav ${open ? 'open' : ''}`} aria-label="Main">
          <NavLink to="/" end onClick={close}>Pickup slots</NavLink>
          {!isCoordinator && <NavLink to="/request" onClick={close}>Request pickup</NavLink>}
          {user && !isCoordinator && <NavLink to="/my-requests" onClick={close}>My requests</NavLink>}
          {isCoordinator && <NavLink to="/coordinator" end onClick={close}>Dashboard</NavLink>}
          {isCoordinator && <NavLink to="/coordinator/slots" onClick={close}>Manage slots</NavLink>}
          <NavLink to="/about" onClick={close}>About</NavLink>
          <span className="nav-sep" aria-hidden="true" />
          {user ? (
            <span className="nav-user">
              <span className="user-chip" title={user.email}>{user.name.split(' ')[0]} <em>{user.role}</em></span>
              <button type="button" className="nav-btn" onClick={onLogout}>Log out</button>
            </span>
          ) : (
            <span className="nav-user">
              <NavLink to="/login" onClick={close}>Log in</NavLink>
              <NavLink to="/register" className="nav-cta" onClick={close}>Sign up</NavLink>
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}

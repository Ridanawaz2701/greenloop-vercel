import { Outlet } from 'react-router-dom';
import Header from './Header.jsx';

export default function Layout() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <main id="main" className="container main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container">GreenLoop · CS344 Web Engineering, Assignment 3 (MERN) · Idea #19 Recycling Pickup Coordinator</div>
      </footer>
    </>
  );
}

import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BarChart3, ClipboardList, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="app-header">
      <div className="header-inner">
        <NavLink to="/dashboard" className="brand-link" onClick={() => setMenuOpen(false)}>
          <BrandLogo size={36} />
        </NavLink>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div id="primary-navigation" className={`header-nav-group ${menuOpen ? 'open' : ''}`}>
          <nav aria-label="Primary" className="nav-links">
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <LayoutDashboard size={17} aria-hidden="true" />
              Dashboard
            </NavLink>
            <NavLink
              to="/readings"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <ClipboardList size={17} aria-hidden="true" />
              Readings
            </NavLink>
            <NavLink
              to="/reports"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <BarChart3 size={17} aria-hidden="true" />
              Reports
            </NavLink>
          </nav>

          <div className="header-user-bar">
            <span className="user-pill">{user?.name}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
            >
              <LogOut size={15} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

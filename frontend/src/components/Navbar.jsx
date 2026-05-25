import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <nav className="navbar">
      {/* Logo */}
      <Link to="/dashboard" className="navbar-logo">
        <div className="navbar-logo-icon">✦</div>
        <span className="navbar-logo-name">
          TaskFlow <em>Pro</em>
        </span>
      </Link>

      {/* Center nav links */}
      <div className="navbar-center">
        <Link
          to="/dashboard"
          className={`navbar-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
        >
          Dashboard
        </Link>
      </div>

      {/* Right side */}
      <div className="navbar-right">
        <div className="navbar-avatar" title={user?.name}>
          {initials}
        </div>
        <span className="navbar-username">{user?.name}</span>
        <button id="logout-btn" className="navbar-logout" onClick={logout}>
          Sign out
        </button>
      </div>
    </nav>
  );
}

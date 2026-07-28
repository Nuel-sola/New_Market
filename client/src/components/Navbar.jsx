import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMenuOpen(false);
  };

  const linkItems = (
    <>
      <Link to="/" onClick={() => setMenuOpen(false)}>Browse</Link>
      <Link to="/occasions" onClick={() => setMenuOpen(false)}>Occasion Bundles</Link>
      <Link to="/contact" onClick={() => setMenuOpen(false)}>Contact Us</Link>
      {user?.role === 'consumer' && <Link to="/post" onClick={() => setMenuOpen(false)}>Post a Request</Link>}
      {user?.role === 'consumer' && <Link to="/my-requests" onClick={() => setMenuOpen(false)}>My Requests</Link>}
      {user?.role === 'business' && <Link to="/dashboard" onClick={() => setMenuOpen(false)}>My Business</Link>}
      {user?.role === 'business' && <Link to="/open-requests" onClick={() => setMenuOpen(false)}>Open Requests</Link>}
      {user?.role === 'admin' && <Link to="/admin" onClick={() => setMenuOpen(false)}>Admin</Link>}
    </>
  );

  return (
    <div className="navbar">
      <Link to="/" className="brand" style={{ fontSize: 19, textDecoration: 'none' }} onClick={() => setMenuOpen(false)}>
        Local&nbsp;Market
      </Link>

      {/* Desktop links -- hidden on mobile via CSS, see theme.css */}
      <div className="links desktop-only">{linkItems}</div>
      <div className="desktop-only">
        {user ? (
          <span className="btn btn-outline" onClick={handleLogout}>Log Out</span>
        ) : (
          <Link to="/login" className="btn btn-primary">Log In</Link>
        )}
      </div>

      {/* Mobile hamburger -- hidden on desktop via CSS */}
      <button className="hamburger mobile-only" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
        {menuOpen ? '✕' : '☰'}
      </button>

      {menuOpen && (
        <div className="mobile-menu">
          <div className="links" style={{ flexDirection: 'column', gap: 16 }}>{linkItems}</div>
          <div style={{ marginTop: 16 }}>
            {user ? (
              <span className="btn btn-outline btn-block" onClick={handleLogout}>Log Out</span>
            ) : (
              <Link to="/login" className="btn btn-primary btn-block" onClick={() => setMenuOpen(false)}>Log In</Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

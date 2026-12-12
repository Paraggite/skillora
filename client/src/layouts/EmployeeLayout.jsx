import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../services/api';
import { Bell, BriefcaseBusiness, Compass, Home, Layers3, Search, UserRound, ClipboardCheck, Sparkles, Plus } from 'lucide-react';

const links = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/assessment', label: 'Assessment', icon: ClipboardCheck },
  { to: '/skills', label: 'My Skills', icon: Layers3 },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/opportunities', label: 'Opportunities', icon: BriefcaseBusiness },
  { to: '/profile', label: 'My Profile', icon: UserRound },
];

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('skillora-user') || 'null') || {};
  } catch {
    return {};
  }
}

export default function EmployeeLayout() {
  const navigate = useNavigate();
  const [user, setUser] = useState(readStoredUser);

  useEffect(() => {
    let active = true;
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (!active || !data?.user) return;
        setUser(data.user);
        localStorage.setItem('skillora-user', JSON.stringify(data.user));
      })
      .catch(() => {});

    function syncUser() {
      setUser(readStoredUser());
    }
    window.addEventListener('skillora-user-updated', syncUser);
    return () => {
      active = false;
      window.removeEventListener('skillora-user-updated', syncUser);
    };
  }, []);

  async function logout() {
    try {
      await api.post('/auth/logout');
    } catch {}
    localStorage.removeItem('skillora-user');
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => navigate('/home')}>
          <span className="brand-mark">
            <Sparkles size={19} />
          </span>
          <span>
            skill<span className="brand-ora">ora</span>
          </span>
        </button>
        <div className="top-search">
          <Search size={17} />
          <input placeholder="Search people, skills or projects" />
        </div>
        <div className="top-actions">
          <button className="icon-button" aria-label="Notifications">
            <Bell size={19} />
            <i />
          </button>
          <button className="avatar avatar-small" onClick={() => navigate('/profile')}>
            {(user.name || 'E').trim().charAt(0).toUpperCase()}
          </button>
        </div>
      </header>
      <div className="workspace">
        <aside className="sidebar">
          <div className="side-profile">
            <div className="avatar avatar-large">
              {(user.name || 'E').trim().charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{user.name || 'Employee'}</strong>
              <span>{user.designation || 'Employee profile'}</span>
            </div>
            <span className="online-dot" />
          </div>
          <p className="side-label">WORKSPACE</p>
          <nav className="side-nav">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="sidebar-tip">
              <span className="tip-icon">
                <Sparkles size={16} />
              </span>
              <strong>Make your work visible</strong>
              <p>Share a project or achievement to help others discover your skills.</p>
              <button onClick={() => navigate('/home')}>
                <Plus size={14} /> Create a post
              </button>
            </div>
            <button className="company-logout" onClick={logout}>
              Sign out
            </button>
            <div className="side-footer">
              Skillora <span>·</span> Discover the potential within
            </div>
          </div>
        </aside>
        <main className="main-content">
          <Outlet context={{ user, setUser }} />
        </main>
      </div>
    </div>
  );
}

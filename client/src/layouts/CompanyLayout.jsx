import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  Sparkles,
  Bell,
  LayoutDashboard,
  Search,
  GitCompareArrows,
  ChartNoAxesCombined,
  LogOut,
  Building2,
  X,
} from 'lucide-react';
import api from '../services/api';

const links = [
  ['/company/overview', 'Overview', LayoutDashboard],
  ['/company/talent', 'Talent discovery', Search],
  ['/company/compare', 'Candidate comparison', GitCompareArrows],
  ['/company/analytics', 'Workforce analytics', ChartNoAxesCombined],
];

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('skillora-user') || 'null') || {};
  } catch {
    return {};
  }
}

export default function CompanyLayout() {
  const nav = useNavigate();
  const [user, setUser] = useState(readStoredUser);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    companyName: '',
    industry: '',
    companySize: '',
    website: '',
    location: '',
    description: '',
    logo: '',
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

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

  function openCompanyProfile() {
    setNotifOpen(false);
    setProfileForm({
      name: user.name || '',
      companyName: user.companyName || '',
      industry: user.industry || '',
      companySize: user.companySize || '',
      website: user.website || '',
      location: user.location || '',
      description: user.description || '',
      logo: user.logo || '',
    });
    setSaveError('');
    setProfileOpen(true);
  }

  async function saveCompanyProfile(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const { data } = await api.patch('/auth/me', profileForm);
      setUser(data.user);
      localStorage.setItem('skillora-user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('skillora-user-updated'));
      setProfileOpen(false);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Unable to update company profile.');
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } catch {}
    localStorage.removeItem('skillora-user');
    window.dispatchEvent(new Event('skillora-user-updated'));
    nav('/login', { replace: true });
  }

  const companyName = user.companyName || 'Company Workspace';
  const companyInitial = companyName.trim().charAt(0).toUpperCase() || 'C';

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => nav('/company/overview')}>
          <span className="brand-mark">
            <Sparkles size={19} />
          </span>
          <span>
            skill<span className="brand-ora">ora</span>
          </span>
        </button>
        <div className="company-top-label">WORKFORCE INTELLIGENCE</div>
        <div className="top-actions relative">
          <button
            className="icon-button"
            aria-label="Notifications"
            onClick={() => setNotifOpen((v) => !v)}
          >
            <Bell size={19} />
          </button>
          {notifOpen && (
            <div className="notif-popover">
              <strong>Notifications</strong>
              <p>
                No unread alerts. Workforce metrics update automatically as employees and
                projects are added.
              </p>
            </div>
          )}
          <button
            className="avatar avatar-small"
            aria-label="Company profile"
            title={`${companyName} profile`}
            onClick={openCompanyProfile}
          >
            {user.logo ? (
              <img src={user.logo} alt={companyName} className="avatar-img" />
            ) : (
              companyInitial
            )}
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="side-profile">
            <div className="avatar avatar-large">
              {user.logo ? (
                <img src={user.logo} alt={companyName} className="avatar-img" />
              ) : (
                companyInitial
              )}
            </div>
            <div>
              <strong>{companyName}</strong>
              <span>{user.industry || user.location || 'Company workspace'}</span>
            </div>
          </div>
          <p className="side-label">WORKSPACE</p>
          <nav className="side-nav">
            {links.map(([to, label, Icon]) => (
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
              <strong>Discover hidden talent</strong>
              <p>
                Search beyond job titles. Explore capabilities demonstrated through real
                workforce skills.
              </p>
              <button onClick={() => nav('/company/talent')}>
                Find talent <Search size={14} />
              </button>
            </div>
            <button className="company-logout" onClick={openCompanyProfile}>
              <Building2 size={15} /> Company profile
            </button>
            <button className="company-logout" onClick={logout}>
              <LogOut size={15} /> Sign out
            </button>
            <div className="side-footer">
              Skillora <span>·</span> Company
            </div>
          </div>
        </aside>

        <main className="main-content">
          <Outlet context={{ user, setUser, openCompanyProfile }} />
        </main>
      </div>

      {profileOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setProfileOpen(false);
          }}
        >
          <form className="post-modal" onSubmit={saveCompanyProfile}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">COMPANY PROFILE</span>
                <h2>{companyName}</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setProfileOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <label>
              Contact person&apos;s name
              <input
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </label>
            <label>
              Company name
              <input
                value={profileForm.companyName}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, companyName: e.target.value }))
                }
                required
              />
            </label>
            <label>
              Industry
              <input
                value={profileForm.industry}
                onChange={(e) => setProfileForm((p) => ({ ...p, industry: e.target.value }))}
                placeholder="e.g. Software & IT"
              />
            </label>
            <label>
              Company size
              <select
                value={profileForm.companySize}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, companySize: e.target.value }))
                }
              >
                <option value="">Select company size</option>
                <option value="1-10">1–10 employees</option>
                <option value="11-50">11–50 employees</option>
                <option value="51-200">51–200 employees</option>
                <option value="201-500">201–500 employees</option>
                <option value="500+">500+ employees</option>
              </select>
            </label>
            <label>
              Location
              <input
                value={profileForm.location}
                onChange={(e) => setProfileForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="e.g. Bengaluru"
              />
            </label>
            <label>
              Website
              <input
                type="url"
                value={profileForm.website}
                onChange={(e) => setProfileForm((p) => ({ ...p, website: e.target.value }))}
                placeholder="https://company.com"
              />
            </label>
            <label>
              Description
              <textarea
                rows="3"
                value={profileForm.description}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Briefly describe your organisation..."
              />
            </label>
            {saveError && <p className="form-error">{saveError}</p>}
            <div className="modal-footer">
              <span>Account email: {user.email}</span>
              <button className="primary-button" disabled={saving}>
                {saving ? 'Saving...' : 'Save profile'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

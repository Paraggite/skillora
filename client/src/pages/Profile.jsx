import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Edit3, X } from 'lucide-react';
import api from '../services/api';

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('skillora-user') || 'null') || {};
  } catch {
    return {};
  }
}

export default function Profile() {
  const outlet = useOutletContext();
  const [details, setDetails] = useState(() => outlet?.user || readStoredUser());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: '',
    employeeId: '',
    department: '',
    designation: '',
    location: '',
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (!active || !data?.user) return;
        setDetails(data.user);
        localStorage.setItem('skillora-user', JSON.stringify(data.user));
        outlet?.setUser?.(data.user);
        window.dispatchEvent(new Event('skillora-user-updated'));
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            'Could not refresh profile from the database. Showing saved session details.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function openEdit() {
    setForm({
      name: details.name || '',
      employeeId: details.employeeId || '',
      department: details.department || '',
      designation: details.designation || '',
      location: details.location || '',
    });
    setSaveError('');
    setEditing(true);
  }

  function updateField(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function saveProfile(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const { data } = await api.patch('/auth/me', form);
      setDetails(data.user);
      localStorage.setItem('skillora-user', JSON.stringify(data.user));
      outlet?.setUser?.(data.user);
      window.dispatchEvent(new Event('skillora-user-updated'));
      setEditing(false);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-wrap subpage">
      <span className="eyebrow">YOUR PROFESSIONAL IDENTITY</span>
      <h1>My profile</h1>

      {loading && !details.name ? (
        <div className="empty-state large-empty">
          <div className="loader" />
          <p>Loading your profile...</p>
        </div>
      ) : (
        <div className="profile-panel">
          <div className="profile-cover" />
          <div className="profile-main">
            <div className="avatar profile-avatar">
              {(details.name || 'E').trim().charAt(0).toUpperCase()}
            </div>
            <div className="profile-copy">
              <h2>{details.name || 'Your name'}</h2>
              <p>
                {details.designation || 'Add your designation'}
                {details.department ? ` · ${details.department}` : ''}
              </p>
              <span>{details.location || 'Add your location'}</span>
            </div>
            <button className="secondary-button" onClick={openEdit}>
              <Edit3 size={15} /> Edit details
            </button>
          </div>
          <div className="profile-details">
            <div>
              <span>Employee ID</span>
              <strong>{details.employeeId || 'Not added'}</strong>
            </div>
            <div>
              <span>Work email</span>
              <strong>{details.email || 'Not added'}</strong>
            </div>
            <div>
              <span>Department</span>
              <strong>{details.department || 'Not added'}</strong>
            </div>
            <div>
              <span>Designation</span>
              <strong>{details.designation || 'Not added'}</strong>
            </div>
            <div>
              <span>Location</span>
              <strong>{details.location || 'Not added'}</strong>
            </div>
            <div>
              <span>Member since</span>
              <strong>
                {details.createdAt
                  ? new Date(details.createdAt).toLocaleDateString()
                  : 'Not available'}
              </strong>
            </div>
          </div>
        </div>
      )}

      {error && <p className="api-note">{error}</p>}

      {editing && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setEditing(false);
          }}
        >
          <form className="post-modal" onSubmit={saveProfile}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">UPDATE PROFILE</span>
                <h2>Edit profile details</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setEditing(false)}
              >
                <X size={20} />
              </button>
            </div>
            <label>
              Full name
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                placeholder="Your full name"
                required
              />
            </label>
            <label>
              Employee ID
              <input
                name="employeeId"
                value={form.employeeId}
                onChange={updateField}
                placeholder="Your company ID"
                required
              />
            </label>
            <label>
              Department
              <input
                name="department"
                value={form.department}
                onChange={updateField}
                placeholder="e.g. Engineering"
                required
              />
            </label>
            <label>
              Designation
              <input
                name="designation"
                value={form.designation}
                onChange={updateField}
                placeholder="e.g. Software Engineer"
                required
              />
            </label>
            <label>
              Location <span className="optional">(optional)</span>
              <input
                name="location"
                value={form.location}
                onChange={updateField}
                placeholder="e.g. Bhopal"
              />
            </label>
            {saveError && <p className="form-error">{saveError}</p>}
            <div className="modal-footer">
              <span>Changes are saved to your Skillora database profile.</span>
              <button className="primary-button" disabled={saving}>
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

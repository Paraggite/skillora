import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import api from '../../services/api';

export default function CompanyRegister() {
  const [form, setForm] = useState({
    name: '',
    companyName: '',
    email: '',
    password: '',
    confirmPassword: '',
    industry: '',
    companySize: '',
    website: '',
    location: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  function change(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post('/auth/register', {
        role: 'company',
        name: form.name.trim(),
        companyName: form.companyName.trim(),
        email: form.email.trim(),
        password: form.password,
        industry: form.industry.trim(),
        companySize: form.companySize,
        website: form.website.trim(),
        location: form.location.trim(),
      });
      localStorage.setItem('skillora-user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('skillora-user-updated'));
      nav('/company/overview', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create company account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="onboarding-page">
      <div className="onboarding-brand">
        <span className="brand-mark">
          <Sparkles size={19} />
        </span>{' '}
        skill<span className="brand-ora">ora</span>
      </div>
      <div className="onboarding-card">
        <span className="eyebrow">CREATE COMPANY WORKSPACE</span>
        <h1>Bring your workforce into focus.</h1>
        <p className="onboarding-intro">
          Register your company to uncover real workforce skills, track active projects, and
          discover internal talent.
        </p>
        <form className="onboarding-form" onSubmit={submit}>
          <div className="form-grid">
            <label>
              Contact person&apos;s name
              <input
                name="name"
                value={form.name}
                onChange={change}
                placeholder="Full name"
                autoComplete="name"
                required
              />
            </label>
            <label>
              Company name
              <input
                name="companyName"
                value={form.companyName}
                onChange={change}
                placeholder="Organisation name"
                autoComplete="organization"
                required
              />
            </label>
            <label>
              Work email
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={change}
                placeholder="you@company.com"
                autoComplete="email"
                required
              />
            </label>
            <label>
              Industry
              <input
                name="industry"
                value={form.industry}
                onChange={change}
                placeholder="e.g. Software & IT"
                required
              />
            </label>
            <label>
              Company size
              <select
                name="companySize"
                value={form.companySize}
                onChange={change}
                required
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
                name="location"
                value={form.location}
                onChange={change}
                placeholder="e.g. Bengaluru"
                required
              />
            </label>
            <label>
              Website <span className="optional">(optional)</span>
              <input
                type="url"
                name="website"
                value={form.website}
                onChange={change}
                placeholder="https://company.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={change}
                placeholder="At least 8 characters"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>
            <label>
              Confirm password
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={change}
                placeholder="Re-enter password"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>
          </div>
          {error && <p className="form-error">{error}</p>}
          <button className="primary-button onboarding-submit" disabled={busy}>
            {busy ? 'Creating workspace...' : 'Create company workspace'}{' '}
            <ArrowRight size={16} />
          </button>
        </form>
        <p className="privacy-note">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

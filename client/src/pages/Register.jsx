import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, ArrowRight, Users, Building2, UploadCloud } from 'lucide-react';
import api from '../services/api';

const INITIAL_FORM = {
  name: '',
  employeeId: '',
  companyId: '',
  companyName: '',
  industry: '',
  companySize: '',
  website: '',
  email: '',
  department: '',
  designation: '',
  location: '',
  experience: '',
  skills: '',
  password: '',
  confirmPassword: '',
};

export default function Register() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'company' ? 'company' : 'employee';

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState(INITIAL_FORM);
  const [companies, setCompanies] = useState([]);
  const [resume, setResume] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    api
      .get('/auth/companies')
      .then(({ data }) => setCompanies(data.companies || []))
      .catch(() => {});
  }, []);

  function selectRole(nextRole) {
    setRole(nextRole);
    setError('');
    setSearchParams(nextRole === 'company' ? { role: 'company' } : {}, { replace: true });
  }

  function update(e) {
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

    const payload =
      role === 'company'
        ? {
            role: 'company',
            name: form.name.trim(),
            companyName: form.companyName.trim(),
            email: form.email.trim(),
            industry: form.industry.trim(),
            companySize: form.companySize,
            website: form.website.trim(),
            location: form.location.trim(),
            password: form.password,
          }
        : {
            role: 'employee',
            name: form.name.trim(),
            employeeId: form.employeeId.trim(),
            companyId: form.companyId || undefined,
            email: form.email.trim(),
            department: form.department.trim(),
            designation: form.designation.trim(),
            location: form.location.trim() || undefined,
            experience: form.experience === '' ? 0 : Number(form.experience),
            skills: form.skills
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            resume: resume?.name || '',
            password: form.password,
          };

    setBusy(true);
    try {
      const { data } = await api.post('/auth/register', payload);
      localStorage.setItem('skillora-user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('skillora-user-updated'));
      nav(data.user.role === 'company' ? '/company/overview' : '/home', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not create your account. Check that the API and database are running.'
      );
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
        <span className="eyebrow">
          {role === 'company' ? 'CREATE COMPANY WORKSPACE' : "LET'S GET STARTED"}
        </span>
        <h1>
          {role === 'company'
            ? 'Bring your workforce into focus.'
            : 'Create your Skillora account.'}
        </h1>
        <p className="onboarding-intro">
          {role === 'company'
            ? 'Register your organisation to explore workforce capabilities, discover hidden talent, and build stronger project teams.'
            : 'Not registered yet? Set up your employee identity so your colleagues and teams can discover your skills and projects.'}
        </p>

        <div className="role-switcher" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={role === 'employee'}
            className={`role-option ${role === 'employee' ? 'active' : ''}`}
            onClick={() => selectRole('employee')}
          >
            <Users size={16} />
            <div>
              <strong>Employee account</strong>
              <span>Share projects, skills &amp; profile</span>
            </div>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'company'}
            className={`role-option ${role === 'company' ? 'active' : ''}`}
            onClick={() => selectRole('company')}
          >
            <Building2 size={16} />
            <div>
              <strong>Company workspace</strong>
              <span>Discover talent &amp; analytics</span>
            </div>
          </button>
        </div>

        <form onSubmit={submit} className="onboarding-form">
          {role === 'employee' ? (
            <>
              <div className="form-grid">
                <label>
                  Full name
                  <input
                    name="name"
                    value={form.name}
                    onChange={update}
                    placeholder="e.g. Parag Gite"
                    autoComplete="name"
                    required
                  />
                </label>
                <label>
                  Employee ID
                  <input
                    name="employeeId"
                    value={form.employeeId}
                    onChange={update}
                    placeholder="Your company ID"
                    required
                  />
                </label>
                <label>
                  Work email
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={update}
                    placeholder="you@company.com"
                    autoComplete="email"
                    required
                  />
                </label>
                <label>
                  Company <span className="optional">(optional)</span>
                  <select name="companyId" value={form.companyId} onChange={update}>
                    <option value="">Select your company</option>
                    {companies.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.companyName}
                        {c.location ? ` (${c.location})` : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Department
                  <input
                    name="department"
                    value={form.department}
                    onChange={update}
                    placeholder="e.g. Engineering"
                    required
                  />
                </label>
                <label>
                  Designation
                  <input
                    name="designation"
                    value={form.designation}
                    onChange={update}
                    placeholder="e.g. Software Engineer"
                    required
                  />
                </label>
                <label>
                  Location <span className="optional">(optional)</span>
                  <input
                    name="location"
                    value={form.location}
                    onChange={update}
                    placeholder="e.g. Bhopal"
                  />
                </label>
                <label>
                  Experience (years) <span className="optional">(optional)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    name="experience"
                    value={form.experience}
                    onChange={update}
                    placeholder="e.g. 2"
                  />
                </label>
                <label className="form-span-full">
                  Skills <span className="optional">(comma separated, optional)</span>
                  <input
                    name="skills"
                    value={form.skills}
                    onChange={update}
                    placeholder="e.g. React.js, Node.js, Python, SQL"
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={update}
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
                    onChange={update}
                    placeholder="Re-enter password"
                    minLength={8}
                    autoComplete="new-password"
                    required
                  />
                </label>
              </div>

              <label className="upload-label">
                Resume <span className="optional">(optional)</span>
                <div className="upload-box">
                  <UploadCloud size={21} />
                  <span>{resume ? resume.name : 'Choose a PDF or DOCX resume'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => setResume(e.target.files[0])}
                  />
                </div>
              </label>
            </>
          ) : (
            <div className="form-grid">
              <label>
                Contact person&apos;s name
                <input
                  name="name"
                  value={form.name}
                  onChange={update}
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
                  onChange={update}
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
                  onChange={update}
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
                  onChange={update}
                  placeholder="e.g. Software & IT"
                  required
                />
              </label>
              <label>
                Company size
                <select name="companySize" value={form.companySize} onChange={update} required>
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
                  onChange={update}
                  placeholder="e.g. Bengaluru"
                  required
                />
              </label>
              <label className="form-span-full">
                Website <span className="optional">(optional)</span>
                <input
                  type="url"
                  name="website"
                  value={form.website}
                  onChange={update}
                  placeholder="https://company.com"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={update}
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
                  onChange={update}
                  placeholder="Re-enter password"
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <button className="primary-button onboarding-submit" disabled={busy}>
            {busy
              ? role === 'company'
                ? 'Creating workspace...'
                : 'Creating account...'
              : role === 'company'
                ? 'Create company workspace'
                : 'Create employee account'}{' '}
            <ArrowRight size={17} />
          </button>

          <p className="privacy-note">
            Already registered? <Link to="/login">Sign in</Link>
          </p>
          <p className="privacy-note">
            Your profile details are intended for your organisation&apos;s Skillora workspace.
          </p>
        </form>
      </div>
    </div>
  );
}

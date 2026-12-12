import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Users,
  UserCheck,
  BriefcaseBusiness,
  Layers3,
  ArrowUpRight,
  Search,
  MapPin,
  Bell,
  Building2,
  Plus,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
  X,
} from 'lucide-react';
import api from '../../services/api';

export default function Overview() {
  const nav = useNavigate();
  const outlet = useOutletContext();

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empForm, setEmpForm] = useState({
    fullName: '',
    email: '',
    password: '',
    employeeId: '',
    designation: '',
    department: '',
    location: '',
    experience: '0',
    availability: '100',
    skills: '',
    bio: '',
  });
  const [empBusy, setEmpBusy] = useState(false);
  const [empError, setEmpError] = useState('');

  const [projModalOpen, setProjModalOpen] = useState(false);
  const [projForm, setProjForm] = useState({
    name: '',
    description: '',
    status: 'active',
    weeks: '8',
    requiredSkills: '',
  });
  const [projBusy, setProjBusy] = useState(false);
  const [projError, setProjError] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/company/dashboard/overview');
      setOverview(data);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load company dashboard data from MongoDB.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    nav(q ? `/company/talent?q=${encodeURIComponent(q)}` : '/company/talent');
  }

  async function createEmployeeSubmit(e) {
    e.preventDefault();
    setEmpBusy(true);
    setEmpError('');
    try {
      await api.post('/company/employees', {
        ...empForm,
        experience: Number(empForm.experience) || 0,
        availability: Number(empForm.availability),
      });
      setEmpForm({
        fullName: '',
        email: '',
        password: '',
        employeeId: '',
        designation: '',
        department: '',
        location: '',
        experience: '0',
        availability: '100',
        skills: '',
        bio: '',
      });
      setEmpModalOpen(false);
      await loadOverview();
    } catch (err) {
      setEmpError(err.response?.data?.message || 'Failed to add employee.');
    } finally {
      setEmpBusy(false);
    }
  }

  async function createProjectSubmit(e) {
    e.preventDefault();
    setProjBusy(true);
    setProjError('');
    try {
      await api.post('/company/projects', {
        ...projForm,
        weeks: Number(projForm.weeks) || 8,
      });
      setProjForm({
        name: '',
        description: '',
        status: 'active',
        weeks: '8',
        requiredSkills: '',
      });
      setProjModalOpen(false);
      await loadOverview();
    } catch (err) {
      setProjError(err.response?.data?.message || 'Failed to create project.');
    } finally {
      setProjBusy(false);
    }
  }

  const company = overview?.company || outlet?.user || {};
  const companyName = company.companyName || 'Your Company';
  const companyInitial = companyName.trim().charAt(0).toUpperCase() || 'C';
  const stats = overview?.stats || {
    totalEmployees: 0,
    availableTalent: 0,
    skillsIdentified: 0,
    activeProjects: 0,
  };
  const skillDistribution = overview?.skillDistribution || [];
  const topTalent = overview?.topTalent || [];
  const recentTalent = overview?.recentTalent || [];
  const skillGaps = overview?.skillGaps || [];
  const projects = overview?.projects || [];
  const allEmployees = overview?.employees || [];
  const maxSkillCount = skillDistribution[0]?.count || 1;

  if (loading && !overview) {
    return (
      <div className="page-wrap subpage">
        <div className="empty-state large-empty">
          <div className="loader" />
          <p>Loading your company dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrap subpage">
      {/* Dashboard Header */}
      <section className="company-header-banner">
        <div className="company-header-left">
          <div className="company-badge-row">
            <div className="avatar company-header-logo">
              {company.logo ? (
                <img src={company.logo} alt={companyName} className="avatar-img" />
              ) : (
                companyInitial
              )}
            </div>
            <div>
              <span className="eyebrow light">
                {company.industry || 'COMPANY WORKSPACE'}
                {company.location ? ` · ${company.location}` : ''}
              </span>
              <h1>Welcome, {companyName}</h1>
            </div>
          </div>
          <p className="company-header-sub">
            Discover your workforce&apos;s hidden potential.
          </p>
        </div>
        <div className="company-header-actions">
          <button
            type="button"
            className="header-ghost-btn"
            onClick={() => outlet?.openCompanyProfile?.()}
          >
            <Building2 size={15} /> Company profile
          </button>
          <button
            type="button"
            className="header-ghost-btn"
            onClick={() => setEmpModalOpen(true)}
          >
            <Plus size={15} /> Add employee
          </button>
          <button
            type="button"
            className="header-solid-btn"
            onClick={() => setProjModalOpen(true)}
          >
            <Plus size={15} /> New project
          </button>
        </div>
      </section>

      {error && <p className="form-error mt-3">{error}</p>}

      {/* Prominent Talent Search */}
      <form className="talent-search-box company-overview-search" onSubmit={handleSearchSubmit}>
        <Search size={19} />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="What talent are you looking for?"
          aria-label="What talent are you looking for?"
        />
        <button type="submit" className="primary-button compact">
          Search talent
        </button>
      </form>

      {/* 4 Statistic Cards */}
      <div className="company-metrics">
        <Metric
          icon={Users}
          label="Total Employees"
          value={stats.totalEmployees}
          note="Registered in your workforce"
        />
        <Metric
          icon={UserCheck}
          label="Available Talent"
          value={stats.availableTalent}
          note="Availability above 0%"
        />
        <Metric
          icon={Layers3}
          label="Skills Identified"
          value={stats.skillsIdentified}
          note="Distinct workforce skills"
        />
        <Metric
          icon={BriefcaseBusiness}
          label="Active Projects"
          value={stats.activeProjects}
          note="Ongoing company initiatives"
        />
      </div>

      {/* Workforce Skill Distribution + Active Projects */}
      <div className="company-grid-two">
        <section className="panel-card">
          <div className="panel-heading">
            <div>
              <h3>Workforce skill distribution</h3>
              <p>Employees listing each skill in MongoDB</p>
            </div>
            <button className="text-button" onClick={() => nav('/company/analytics')}>
              View analytics <ArrowUpRight size={14} />
            </button>
          </div>
          {skillDistribution.length ? (
            <div className="skill-bars">
              {skillDistribution.map((s) => (
                <div className="skill-bar-row" key={s.name}>
                  <div>
                    <span>{s.name}</span>
                    <strong>
                      {s.count} {s.count === 1 ? 'employee' : 'employees'}
                    </strong>
                  </div>
                  <div className="bar-track">
                    <i
                      style={{
                        width: `${Math.max(8, Math.round((s.count / maxSkillCount) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <h3>No skill data yet</h3>
              <p>
                Add employees or have employees register under {companyName} with their skills
                to see real workforce skill distributions.
              </p>
            </div>
          )}
        </section>

        <section className="panel-card">
          <div className="panel-heading">
            <div>
              <h3>Active &amp; planned projects</h3>
              <p>Projects belonging to {companyName}</p>
            </div>
            <button className="text-button" onClick={() => setProjModalOpen(true)}>
              + Add project
            </button>
          </div>
          {projects.length ? (
            <div>
              {projects.slice(0, 5).map((p) => (
                <div className="mini-project" key={p._id}>
                  <div className="project-symbol">
                    <BriefcaseBusiness size={17} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <strong>{p.name}</strong>
                    <span>
                      {p.status} · {p.weeks} weeks
                      {p.requiredSkills?.length
                        ? ` · ${p.requiredSkills.slice(0, 3).join(', ')}`
                        : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <h3>No projects created yet</h3>
              <p>
                Create a project with required skills to track active initiatives and identify
                workforce skill gaps.
              </p>
            </div>
          )}
          <button
            className="primary-button full-button"
            onClick={() => nav('/company/talent')}
          >
            Explore talent search <Search size={15} />
          </button>
        </section>
      </div>

      {/* Top Talent */}
      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <h3>Top talent</h3>
            <p>Employees ranked by verified skills, experience, and availability</p>
          </div>
          <button className="text-button" onClick={() => nav('/company/talent')}>
            All talent <ArrowUpRight size={14} />
          </button>
        </div>

        {topTalent.length ? (
          <div className="talent-card-grid">
            {topTalent.map((emp) => (
              <article className="talent-mini-card" key={emp._id}>
                <div className="talent-mini-head">
                  <div className="avatar">
                    {emp.profileImage ? (
                      <img src={emp.profileImage} alt={emp.fullName} className="avatar-img" />
                    ) : (
                      (emp.fullName || 'E').trim().charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <strong>{emp.fullName}</strong>
                    <span>{emp.designation || 'Team member'}</span>
                    <small>{emp.department || 'General'}</small>
                  </div>
                  <span className={`availability ${emp.availability === 0 ? 'busy' : ''}`}>
                    {emp.availability}% avail
                  </span>
                </div>
                <div className="talent-mini-meta">
                  <span>{emp.experience} yrs exp</span>
                  {emp.location && (
                    <span>
                      <MapPin size={11} /> {emp.location}
                    </span>
                  )}
                </div>
                <div className="tag-row">
                  {emp.skills?.length ? (
                    emp.skills.slice(0, 5).map((skill) => (
                      <span className="skill-tag" key={skill}>
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="muted text-[11px]">No skills listed yet</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state compact-empty">
            <div className="empty-icon">
              <Sparkles size={22} />
            </div>
            <h3>No employees in your workforce yet</h3>
            <p>
              Add an employee record or have employees select {companyName} during registration
              to discover top talent here.
            </p>
          </div>
        )}
      </section>

      {/* Recently Discovered Talent + Workforce Skill Gaps */}
      <div className="company-grid-two">
        <section className="panel-card">
          <div className="panel-heading">
            <div>
              <h3>Recently discovered talent</h3>
              <p>Latest employee profiles added to {companyName}</p>
            </div>
            <Clock size={17} className="text-[#8866d0]" />
          </div>
          {recentTalent.length ? (
            <div className="employee-table">
              {recentTalent.map((emp) => (
                <div className="employee-row" key={emp._id}>
                  <div className="avatar">
                    {emp.profileImage ? (
                      <img src={emp.profileImage} alt={emp.fullName} className="avatar-img" />
                    ) : (
                      (emp.fullName || 'E').trim().charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="employee-main">
                    <strong>{emp.fullName}</strong>
                    <span>
                      {emp.designation || 'Employee'} · {emp.department || 'Unassigned'}
                      {emp.skills?.length ? ` · ${emp.skills.slice(0, 3).join(', ')}` : ''}
                    </span>
                  </div>
                  <span className={`availability ${emp.availability === 0 ? 'busy' : ''}`}>
                    {emp.availability}% available
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <h3>No recent talent records</h3>
              <p>Newly joined employees and their skills will appear here automatically.</p>
            </div>
          )}
        </section>

        <section className="panel-card">
          <div className="panel-heading">
            <div>
              <h3>Workforce skill gaps</h3>
              <p>Project requirements compared against current employees</p>
            </div>
            <AlertTriangle size={17} className="text-[#8866d0]" />
          </div>
          {projects.length === 0 || stats.totalEmployees === 0 ? (
            <div className="empty-state compact-empty">
              <h3>Skill gap analysis unavailable yet</h3>
              <p>
                {projects.length === 0 && stats.totalEmployees === 0
                  ? 'Add company projects with required skills and employee profiles to calculate skill gaps.'
                  : projects.length === 0
                    ? 'Create at least one project with required skills to compare against your workforce.'
                    : 'Add employees with skills to compare against your project requirements.'}
              </p>
            </div>
          ) : skillGaps.length === 0 ? (
            <div className="empty-state compact-empty">
              <h3>No project skills specified</h3>
              <p>Add required skills to your projects to run skill gap comparisons.</p>
            </div>
          ) : (
            <div className="gap-list">
              {skillGaps.map((gap) => (
                <div className="gap-row" key={gap.skill}>
                  <div>
                    <strong>{gap.skill}</strong>
                    <span>
                      Needed by {gap.requiredByProjects}{' '}
                      {gap.requiredByProjects === 1 ? 'project' : 'projects'} ·{' '}
                      {gap.availableCount}{' '}
                      {gap.availableCount === 1 ? 'employee' : 'employees'} available
                    </span>
                  </div>
                  <span className={`gap-badge ${gap.status}`}>
                    {gap.status === 'missing' ? (
                      <>
                        <AlertTriangle size={12} /> Missing
                      </>
                    ) : gap.status === 'underrepresented' ? (
                      <>
                        <AlertTriangle size={12} /> Underrepresented
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={12} /> Covered
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* All Employees Directory */}
      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <h3>All employees ({allEmployees.length})</h3>
            <p>Every registered employee profile in MongoDB</p>
          </div>
          <button className="text-button" onClick={() => nav('/company/talent')}>
            Search &amp; filter <ArrowUpRight size={14} />
          </button>
        </div>
        {allEmployees.length ? (
          <div className="employee-table">
            {allEmployees.map((emp) => (
              <div className="employee-row" key={emp._id}>
                <div className="avatar">
                  {emp.profileImage ? (
                    <img src={emp.profileImage} alt={emp.fullName} className="avatar-img" />
                  ) : (
                    (emp.fullName || 'E').trim().charAt(0).toUpperCase()
                  )}
                </div>
                <div className="employee-main">
                  <strong>{emp.fullName}</strong>
                  <span>
                    {emp.designation || 'Employee'} · {emp.department || 'Unassigned'}
                    {emp.experience ? ` · ${emp.experience} yrs` : ''}
                    {emp.skills?.length ? ` · ${emp.skills.slice(0, 4).join(', ')}` : ''}
                  </span>
                </div>
                {emp.location && (
                  <span className="location-text">
                    <MapPin size={12} /> {emp.location}
                  </span>
                )}
                <span className={`availability ${emp.availability === 0 ? 'busy' : ''}`}>
                  {emp.availability}% available
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state compact-empty">
            <h3>No employees found</h3>
            <p>
              Employees who register on Skillora or are added here will appear in this
              directory.
            </p>
          </div>
        )}
      </section>

      {/* Add Employee Modal */}
      {empModalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setEmpModalOpen(false);
          }}
        >
          <form className="post-modal" onSubmit={createEmployeeSubmit}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">ADD TO WORKFORCE</span>
                <h2>New employee record</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setEmpModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <label>
              Full name
              <input
                value={empForm.fullName}
                onChange={(e) => setEmpForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="e.g. Ananya Sharma"
                required
              />
            </label>
            <label>
              Work email
              <input
                type="email"
                value={empForm.email}
                onChange={(e) => setEmpForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="ananya@company.com"
                required
              />
            </label>
            <label>
              Account password (min 8 chars)
              <input
                type="password"
                minLength={8}
                value={empForm.password}
                onChange={(e) => setEmpForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Initial password for employee login"
                required
              />
            </label>
            <label>
              Employee ID <span className="optional">(optional, auto-generated if blank)</span>
              <input
                value={empForm.employeeId}
                onChange={(e) => setEmpForm((p) => ({ ...p, employeeId: e.target.value }))}
                placeholder="e.g. EMP-101"
              />
            </label>
            <label>
              Designation
              <input
                value={empForm.designation}
                onChange={(e) => setEmpForm((p) => ({ ...p, designation: e.target.value }))}
                placeholder="e.g. Full Stack Developer"
                required
              />
            </label>
            <label>
              Department
              <input
                value={empForm.department}
                onChange={(e) => setEmpForm((p) => ({ ...p, department: e.target.value }))}
                placeholder="e.g. Engineering"
                required
              />
            </label>
            <label>
              Location
              <input
                value={empForm.location}
                onChange={(e) => setEmpForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="e.g. Bengaluru"
              />
            </label>
            <label>
              Experience (years)
              <input
                type="number"
                min="0"
                step="0.5"
                value={empForm.experience}
                onChange={(e) => setEmpForm((p) => ({ ...p, experience: e.target.value }))}
              />
            </label>
            <label>
              Availability (%)
              <input
                type="number"
                min="0"
                max="100"
                value={empForm.availability}
                onChange={(e) => setEmpForm((p) => ({ ...p, availability: e.target.value }))}
              />
            </label>
            <label>
              Skills (comma separated)
              <input
                value={empForm.skills}
                onChange={(e) => setEmpForm((p) => ({ ...p, skills: e.target.value }))}
                placeholder="React.js, Node.js, Python, SQL"
              />
            </label>
            <label>
              Bio / Summary <span className="optional">(optional)</span>
              <textarea
                rows="2"
                value={empForm.bio}
                onChange={(e) => setEmpForm((p) => ({ ...p, bio: e.target.value }))}
                placeholder="Key project experience or strengths..."
              />
            </label>
            {empError && <p className="form-error">{empError}</p>}
            <div className="modal-footer">
              <span>Creates a real User + Employee record linked to {companyName}.</span>
              <button className="primary-button" disabled={empBusy}>
                {empBusy ? 'Saving...' : 'Add employee'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Project Modal */}
      {projModalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setProjModalOpen(false);
          }}
        >
          <form className="post-modal" onSubmit={createProjectSubmit}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">COMPANY INITIATIVE</span>
                <h2>Create project</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setProjModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <label>
              Project name
              <input
                value={projForm.name}
                onChange={(e) => setProjForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. AI Skill Intelligence Platform"
                required
              />
            </label>
            <label>
              Description
              <textarea
                rows="3"
                value={projForm.description}
                onChange={(e) =>
                  setProjForm((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Goals, deliverables, and team scope..."
              />
            </label>
            <label>
              Status
              <select
                value={projForm.status}
                onChange={(e) => setProjForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="active">Active</option>
                <option value="planned">Planned</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label>
              Duration (weeks)
              <input
                type="number"
                min="1"
                value={projForm.weeks}
                onChange={(e) => setProjForm((p) => ({ ...p, weeks: e.target.value }))}
              />
            </label>
            <label>
              Required skills (comma separated)
              <input
                value={projForm.requiredSkills}
                onChange={(e) =>
                  setProjForm((p) => ({ ...p, requiredSkills: e.target.value }))
                }
                placeholder="React.js, Python, SQL, Leadership"
              />
            </label>
            {projError && <p className="form-error">{projError}</p>}
            <div className="modal-footer">
              <span>Used for Active Projects count and Skill Gap analysis.</span>
              <button className="primary-button" disabled={projBusy}>
                {projBusy ? 'Creating...' : 'Create project'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Metric({ icon: Icon, label, value, note }) {
  return (
    <div className="metric-card">
      <span className="metric-icon">
        <Icon size={18} />
      </span>
      <span className="metric-label">{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

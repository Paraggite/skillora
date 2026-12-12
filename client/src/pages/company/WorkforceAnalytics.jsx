import { useEffect, useState } from 'react';
import { ChartNoAxesCombined, Users, MapPin, Activity } from 'lucide-react';
import api from '../../services/api';

export default function WorkforceAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/company/analytics')
      .then(({ data }) => {
        if (!active) return;
        setAnalytics(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load workforce analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="page-wrap subpage">
        <div className="empty-state large-empty">
          <div className="loader" />
          <p>Loading workforce analytics...</p>
        </div>
      </div>
    );
  }

  const total = analytics?.totalEmployees || 0;
  const depts = analytics?.byDepartment || [];
  const locations = analytics?.byLocation || [];
  const availability = analytics?.byAvailability || [];
  const skills = analytics?.topSkills || [];

  return (
    <div className="page-wrap subpage">
      <span className="eyebrow">WORKFORCE ANALYTICS</span>
      <h1>Understand your workforce.</h1>
      <p className="page-lead">
        Live distribution of departments, locations, availability, and skills across your
        company&apos;s MongoDB employee records.
      </p>

      <div className="analytics-banner">
        <ChartNoAxesCombined size={23} />
        <div>
          <strong>Live MongoDB workforce breakdown</strong>
          <span>
            {total} total {total === 1 ? 'employee' : 'employees'} ·{' '}
            {analytics?.availableEmployees || 0} available ·{' '}
            {analytics?.activeProjects || 0} active projects.
          </span>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      {total === 0 ? (
        <div className="empty-state large-empty">
          <h3>No analytics available yet</h3>
          <p>
            Once employees are registered or added to your company workspace, department,
            location, availability, and skill distributions will appear here.
          </p>
        </div>
      ) : (
        <div className="analytics-grid">
          <section className="panel-card">
            <div className="panel-heading">
              <div>
                <h3>Employees by department</h3>
                <p>Distribution across functions</p>
              </div>
              <Users size={18} />
            </div>
            {depts.map((d) => (
              <Bar key={d.name} name={d.name} value={d.count} max={total} />
            ))}
          </section>

          <section className="panel-card">
            <div className="panel-heading">
              <div>
                <h3>Employees by location</h3>
                <p>Geographic distribution</p>
              </div>
              <MapPin size={18} />
            </div>
            {locations.map((d) => (
              <Bar key={d.name} name={d.name} value={d.count} max={total} />
            ))}
          </section>

          <section className="panel-card">
            <div className="panel-heading">
              <div>
                <h3>Workforce availability</h3>
                <p>Capacity across employees</p>
              </div>
              <Activity size={18} />
            </div>
            {availability.map((d) => (
              <Bar key={d.name} name={d.name} value={d.count} max={total} />
            ))}
          </section>

          <section className="panel-card">
            <div className="panel-heading">
              <div>
                <h3>Top listed skills</h3>
                <p>Employees listing each skill</p>
              </div>
            </div>
            {skills.length ? (
              skills.map((s) => (
                <Bar key={s.name} name={s.name} value={s.count} max={total} />
              ))
            ) : (
              <p className="data-disclaimer">No skills listed by employees yet.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function Bar({ name, value, max }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="skill-bar-row analytics-bar">
      <div>
        <span>{name}</span>
        <strong>{value}</strong>
      </div>
      <div className="bar-track">
        <i style={{ width: `${Math.max(4, pct)}%` }} />
      </div>
    </div>
  );
}

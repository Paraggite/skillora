import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  GitCompareArrows,
  Check,
  MapPin,
  Award,
  BriefcaseBusiness,
  Eye,
  X,
  Users,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

import api from '../../services/api';

export default function CandidateComparison() {
  const [employees, setEmployees] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [compareMode, setCompareMode] = useState(false);
  const [showComparison, setShowComparison] = useState(false);

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All Departments');
  const [expandedEmployee, setExpandedEmployee] = useState(null);

  useEffect(() => {
    let active = true;

    api
      .get('/company/employees')
      .then(({ data }) => {
        if (!active) return;

        setEmployees(data.employees || []);
      })
      .catch((err) => {
        if (!active) return;

        setError(
          err.response?.data?.message ||
          'Unable to load company employees.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const departments = useMemo(() => {
    return [
      'All Departments',
      ...new Set(
        employees
          .map((e) => e.department)
          .filter(Boolean)
      ),
    ];
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      const matchesSearch = [
        e.fullName,
        e.designation,
        e.department,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesDepartment =
        department === 'All Departments' ||
        e.department === department;

      return matchesSearch && matchesDepartment;
    });
  }, [employees, search, department]);

  const chosen = employees.filter((e) =>
    selected.includes(e._id)
  );

  function toggleEmployee(id) {
    setSelected((current) => {
      if (current.includes(id)) {
        return current.filter((x) => x !== id);
      }

      return [...current, id];
    });
  }

  function enableComparison() {
    setCompareMode(true);
    setShowComparison(false);
    setSelected([]);
  }

  function cancelComparison() {
    setCompareMode(false);
    setShowComparison(false);
    setSelected([]);
  }

  function getScore(value) {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    const score = Number(value);

    return Number.isFinite(score) ? score : null;
  }

  if (loading) {
    return (
      <div className="page-wrap subpage">
        <div className="empty-state large-empty">
          <div className="loader" />
          <p>Loading employee assessments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrap subpage">

      {/* HEADER */}

      <span className="eyebrow">
        WORKFORCE INTELLIGENCE
      </span>

      <h1>Employee Assessment Overview</h1>

      <p className="page-lead">
        Explore individual employee performance, competency
        scores, professional skills and assessment results.
      </p>

      {error && (
        <p className="form-error">{error}</p>
      )}

      {/* STATS */}

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-7">

        <div className="panel-card">
          <div className="flex items-center gap-3">
            <Users size={22} />
            <div>
              <p className="muted text-sm">Total Employees</p>
              <h2 className="text-2xl font-semibold">
                {employees.length}
              </h2>
            </div>
          </div>
        </div>

        <div className="panel-card">
          <div className="flex items-center gap-3">
            <Award size={22} />
            <div>
              <p className="muted text-sm">Assessed Employees</p>
              <h2 className="text-2xl font-semibold">
                {
                  employees.filter(
                    (e) =>
                      e.assessmentSummary?.percentage !== null &&
                      e.assessmentSummary?.percentage !== undefined
                  ).length
                }
              </h2>
            </div>
          </div>
        </div>

        <div className="panel-card">
          <div className="flex items-center gap-3">
            <GitCompareArrows size={22} />
            <div>
              <p className="muted text-sm">Comparison</p>
              <h2 className="text-lg font-semibold">
                Optional
              </h2>
            </div>
          </div>
        </div>

      </section>

      {/* SEARCH AND FILTER */}

      <section className="panel-card mb-6">

        <div className="flex flex-col md:flex-row gap-4 justify-between">

          <div className="flex items-center gap-2 border rounded-xl px-3 flex-1">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent outline-none py-3"
            />
          </div>

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="border rounded-xl px-4 py-3 bg-transparent"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {!compareMode ? (
            <button
              onClick={enableComparison}
              className="btn-primary flex items-center justify-center gap-2"
            >
              <GitCompareArrows size={17} />
              Compare Employees
            </button>
          ) : (
            <button
              onClick={cancelComparison}
              className="btn-secondary flex items-center justify-center gap-2"
            >
              <X size={17} />
              Cancel Comparison
            </button>
          )}

        </div>

        {compareMode && (
          <div className="mt-4 flex flex-col sm:flex-row justify-between gap-3 items-start sm:items-center">

            <p className="text-sm muted">
              Select at least two employees to compare.
              ({selected.length} selected)
            </p>

            <button
              disabled={selected.length < 2}
              onClick={() => setShowComparison(true)}
              className="btn-primary disabled:opacity-40"
            >
              Compare Selected
            </button>

          </div>
        )}

      </section>

      {/* EMPLOYEE LIST */}

      {employees.length === 0 ? (

        <div className="empty-state large-empty">
          <Users size={30} />
          <h3>No employees found</h3>
          <p>
            Employees registered with your company will
            appear here.
          </p>
        </div>

      ) : filteredEmployees.length === 0 ? (

        <div className="empty-state">
          <h3>No matching employees</h3>
          <p>Try changing your search or department filter.</p>
        </div>

      ) : (

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {filteredEmployees.map((e) => {
            const scoreEntries = Object.entries(
              e.assessmentScores || {}
            );

            const overallScore = getScore(
              e.assessmentSummary?.percentage
            );

            const isSelected = selected.includes(e._id);

            const expanded = expandedEmployee === e._id;

            return (

              <article
                key={e._id}
                className={`panel-card ${isSelected ? 'border-2 border-current' : ''
                  }`}
              >

                {/* EMPLOYEE HEADER */}

                <div className="flex items-start gap-3">

                  {compareMode && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleEmployee(e._id)}
                      className="mt-3 w-4 h-4"
                    />
                  )}

                  <div className="avatar avatar-large">

                    {e.profileImage ? (
                      <img
                        src={e.profileImage}
                        alt={e.fullName}
                        className="avatar-img"
                      />
                    ) : (
                      (e.fullName || 'E')
                        .trim()
                        .charAt(0)
                        .toUpperCase()
                    )}

                  </div>

                  <div className="flex-1 min-w-0">

                    <h3 className="font-semibold text-lg">
                      {e.fullName}
                    </h3>

                    <p className="text-sm muted">
                      {e.designation || 'Employee'}
                    </p>

                    <p className="text-sm muted">
                      {e.department || 'Unassigned'}
                    </p>

                    <div className="flex flex-wrap gap-3 mt-2 text-xs muted">

                      <span className="flex items-center gap-1">
                        <BriefcaseBusiness size={13} />
                        {e.experience ?? 0} years
                      </span>

                      {e.location && (
                        <span className="flex items-center gap-1">
                          <MapPin size={13} />
                          {e.location}
                        </span>
                      )}

                    </div>

                  </div>

                  <span
                    className={`availability ${overallScore === null ? 'busy' : ''
                      }`}
                  >
                    {overallScore !== null
                      ? `${overallScore}%`
                      : 'Not Assessed'}
                  </span>

                </div>

                {/* OVERALL SCORE */}

                <div className="mt-5">

                  <div className="flex justify-between mb-2">
                    <strong className="text-sm">
                      Overall Assessment
                    </strong>

                    <strong className="text-sm">
                      {overallScore !== null
                        ? `${overallScore}%`
                        : 'Not available'}
                    </strong>
                  </div>

                  <div className="bar-track">
                    <i
                      style={{
                        width: `${overallScore !== null
                            ? Math.max(
                              0,
                              Math.min(100, overallScore)
                            )
                            : 0
                          }%`,
                      }}
                    />
                  </div>

                </div>

                {/* COMPETENCY SCORES */}

                <div className="mt-5">

                  <div className="flex justify-between items-center mb-3">

                    <strong className="text-sm flex items-center gap-2">
                      <Award size={16} />
                      Competency Scores
                    </strong>

                    <span className="text-xs muted">
                      {scoreEntries.length} categories
                    </span>

                  </div>

                  {scoreEntries.length > 0 ? (

                    <div className="space-y-4">

                      {scoreEntries.map(([label, value]) => {
                        const score = getScore(value);

                        return (
                          <div key={label}>

                            <div className="flex justify-between text-sm mb-1">
                              <span>{label}</span>

                              <strong>
                                {score !== null
                                  ? `${score}%`
                                  : 'N/A'}
                              </strong>
                            </div>

                            <div className="bar-track">
                              <i
                                style={{
                                  width: `${score !== null
                                      ? Math.max(
                                        0,
                                        Math.min(100, score)
                                      )
                                      : 0
                                    }%`,
                                }}
                              />
                            </div>

                          </div>
                        );
                      })}

                    </div>

                  ) : (

                    <p className="compare-empty-note">
                      No assessment scores recorded yet.
                      Scores will appear after the employee
                      completes an assessment.
                    </p>

                  )}

                </div>

                {/* SKILLS */}

                <div className="mt-5">

                  <strong className="text-sm">
                    Professional Skills
                  </strong>

                  <div className="tag-row mt-2">

                    {e.skills?.length ? (
                      e.skills.map((skill, index) => (
                        <span
                          className="skill-tag"
                          key={`${skill}-${index}`}
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="muted text-xs">
                        No skills listed yet
                      </span>
                    )}

                  </div>

                </div>

                {/* DETAILS BUTTON */}

                <button
                  onClick={() =>
                    setExpandedEmployee(
                      expanded ? null : e._id
                    )
                  }
                  className="w-full mt-5 flex justify-center items-center gap-2 border rounded-xl py-3 text-sm"
                >

                  <Eye size={16} />

                  {expanded
                    ? 'Hide Employee Details'
                    : 'View Full Employee Details'}

                  {expanded ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}

                </button>

                {/* EXPANDED DETAILS */}

                {expanded && (

                  <div className="mt-5 pt-5 border-t space-y-4">

                    <div>
                      <strong className="text-sm">
                        Professional Summary
                      </strong>

                      <p className="text-sm muted mt-2">
                        {e.bio || 'No professional summary provided.'}
                      </p>
                    </div>

                    <div>
                      <strong className="text-sm">
                        Projects
                      </strong>

                      {e.projects?.length ? (
                        <ul className="mt-2 space-y-2">
                          {e.projects.map((p, i) => (
                            <li
                              key={i}
                              className="text-sm muted"
                            >
                              • {p}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm muted mt-2">
                          No projects added.
                        </p>
                      )}
                    </div>

                    <div>
                      <strong className="text-sm">
                        Certifications
                      </strong>

                      <p className="text-sm muted mt-2">
                        {e.certifications?.length
                          ? e.certifications.join(', ')
                          : 'No certifications provided.'}
                      </p>
                    </div>

                  </div>

                )}

              </article>

            );
          })}

        </section>

      )}

      {/* OPTIONAL COMPARISON */}

      {compareMode && showComparison && (

        <section className="mt-10">

          <div className="flex justify-between items-center mb-5">

            <div>
              <span className="eyebrow">
                OPTIONAL COMPARISON
              </span>

              <h2 className="text-2xl font-semibold">
                Employee Comparison
              </h2>
            </div>

            <button
              onClick={() => setShowComparison(false)}
              className="btn-secondary"
            >
              Close Comparison
            </button>

          </div>

          <div className="overflow-x-auto">

            <table className="w-full border-collapse text-sm">

              <thead>
                <tr>
                  <th className="text-left p-3 border">
                    Competency
                  </th>

                  {chosen.map((e) => (
                    <th
                      key={e._id}
                      className="text-left p-3 border"
                    >
                      {e.fullName}
                    </th>
                  ))}

                </tr>
              </thead>

              <tbody>

                {[
                  'Overall Assessment',
                  ...new Set(
                    chosen.flatMap((e) =>
                      Object.keys(e.assessmentScores || {})
                    )
                  ),
                ].map((category) => (

                  <tr key={category}>

                    <td className="p-3 border font-medium">
                      {category}
                    </td>

                    {chosen.map((e) => {

                      const value =
                        category === 'Overall Assessment'
                          ? e.assessmentSummary?.percentage
                          : e.assessmentScores?.[category];

                      const score = getScore(value);

                      return (
                        <td
                          key={e._id}
                          className="p-3 border"
                        >
                          {score !== null
                            ? `${score}%`
                            : 'Not assessed'}
                        </td>
                      );

                    })}

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          <p className="data-disclaimer mt-4">
            Comparison is based on available employee assessment
            records. Missing scores are not estimated.
          </p>

        </section>

      )}

    </div>
  );
}
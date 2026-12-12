import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, MapPin, SlidersHorizontal } from 'lucide-react';
import api from '../../services/api';

export default function TalentDiscovery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [department, setDepartment] = useState('All departments');
  const [location, setLocation] = useState('All locations');
  const [minExperience, setMinExperience] = useState('');
  const [availability, setAvailability] = useState('all');

  const [results, setResults] = useState([]);
  const [filterOptions, setFilterOptions] = useState({ departments: [], locations: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = {};
    if (query.trim()) params.q = query.trim();
    if (department !== 'All departments') params.department = department;
    if (location !== 'All locations') params.location = location;
    if (minExperience !== '') params.minExperience = minExperience;
    if (availability !== 'all') params.availability = availability;

    api
      .get('/company/talent/search', { params })
      .then(({ data }) => {
        if (!active) return;
        setResults(data.talent || []);
        if (data.filters) {
          setFilterOptions(data.filters);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to search company talent.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, department, location, minExperience, availability]);

  function onQueryChange(val) {
    setQuery(val);
    setSearchParams(val.trim() ? { q: val.trim() } : {}, { replace: true });
  }

  return (
    <div className="page-wrap subpage">
      <span className="eyebrow">TALENT DISCOVERY</span>
      <h1>Find capability, not just titles.</h1>
      <p className="page-lead">
        Search your company&apos;s workforce by skills, designation, department, experience,
        location, and availability.
      </p>

      <div className="talent-search-box">
        <Search size={19} />
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="What talent are you looking for?"
        />
        <span>
          {results.length} {results.length === 1 ? 'profile' : 'profiles'}
        </span>
      </div>

      <div className="filter-row">
        <SlidersHorizontal size={15} />
        <select value={department} onChange={(e) => setDepartment(e.target.value)}>
          <option>All departments</option>
          {filterOptions.departments.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>

        <select value={location} onChange={(e) => setLocation(e.target.value)}>
          <option>All locations</option>
          {filterOptions.locations.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>

        <select value={minExperience} onChange={(e) => setMinExperience(e.target.value)}>
          <option value="">Any experience</option>
          <option value="1">1+ years</option>
          <option value="3">3+ years</option>
          <option value="5">5+ years</option>
          <option value="8">8+ years</option>
        </select>

        <select value={availability} onChange={(e) => setAvailability(e.target.value)}>
          <option value="all">Any availability</option>
          <option value="available">Available (&gt; 0%)</option>
          <option value="50">50%+ available</option>
          <option value="unavailable">Fully allocated (0%)</option>
        </select>

        <span className="data-disclaimer">Live MongoDB workforce records.</span>
      </div>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <div className="empty-state">
          <div className="loader" />
          <p>Searching company workforce...</p>
        </div>
      ) : results.length ? (
        <div className="candidate-list">
          {results.map((e) => (
            <article className="candidate-card" key={e._id}>
              <div className="candidate-top">
                <div className="avatar avatar-large">
                  {e.profileImage ? (
                    <img src={e.profileImage} alt={e.fullName} className="avatar-img" />
                  ) : (
                    (e.fullName || 'E').trim().charAt(0).toUpperCase()
                  )}
                </div>
                <div className="candidate-identity">
                  <h3>{e.fullName}</h3>
                  <p>
                    {e.designation || 'Employee'} · {e.department || 'Unassigned'}
                  </p>
                  <span>
                    <MapPin size={12} />
                    {e.location || 'Location not set'} <i /> {e.experience ?? 0} years
                    experience
                  </span>
                </div>
                <div className="candidate-availability">
                  <strong>{e.availability ?? 0}%</strong>
                  <span>availability</span>
                </div>
              </div>

              <div className="candidate-evidence">
                <strong>Skills listed</strong>
                <div className="tag-row">
                  {e.skills?.length ? (
                    e.skills.map((s) => (
                      <span className="skill-tag" key={s}>
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="muted text-[11px]">No skills listed yet</span>
                  )}
                </div>

                {e.bio && (
                  <>
                    <strong>Profile summary</strong>
                    <p>{e.bio}</p>
                  </>
                )}

                {e.projects?.length > 0 && (
                  <>
                    <strong>Project experience</strong>
                    {e.projects.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </>
                )}
              </div>

              {query.trim() && e.match !== null && (
                <div className="keyword-match">
                  <span>{e.match}% keyword overlap</span>
                  <small>Informational search relevance across listed profile fields.</small>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h3>No matching talent found</h3>
          <p>
            {query.trim() || department !== 'All departments' || location !== 'All locations'
              ? 'Try broadening your search keywords or clearing filters.'
              : 'No employees are currently linked to your company workspace yet.'}
          </p>
        </div>
      )}
    </div>
  );
}

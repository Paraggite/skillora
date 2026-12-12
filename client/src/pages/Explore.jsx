import { useEffect, useMemo, useState } from 'react';
import { Compass, Search } from 'lucide-react';
import api from '../services/api';
import PostCard from '../components/PostCard';

export default function Explore() {
  const [posts, setPosts] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/posts')
      .then(({ data }) => {
        if (!active) return;
        setPosts(data.posts || []);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load shared posts from the Skillora API.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((p) => {
      const text = [
        p.authorName,
        p.authorTitle,
        p.department,
        p.projectTitle,
        p.content,
        ...(p.skills || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }, [posts, query]);

  return (
    <div className="page-wrap subpage">
      <span className="eyebrow">PEOPLE &amp; IDEAS</span>
      <h1>Explore</h1>
      <p className="page-lead">
        Discover colleagues, shared projects, and capabilities across your organisation.
      </p>

      <div className="explore-search mb-6">
        <Search size={18} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by employee, skill, department or project"
        />
      </div>

      {error && <p className="api-note mb-4">{error}</p>}

      {loading ? (
        <div className="empty-state large-empty">
          <div className="loader" />
          <p>Loading organisation posts...</p>
        </div>
      ) : filteredPosts.length > 0 ? (
        <div className="feed-list">
          {filteredPosts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
      ) : (
        <div className="empty-state large-empty">
          <div className="empty-icon">
            <Compass size={25} />
          </div>
          <h3>
            {query.trim() ? 'No matching posts found' : 'Discover your organisation'}
          </h3>
          <p>
            {query.trim()
              ? 'Try searching for another skill, project title, or employee name.'
              : 'Employee profiles and shared projects will appear here as people join and contribute to Skillora.'}
          </p>
        </div>
      )}
    </div>
  );
}

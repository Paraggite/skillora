import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ArrowRight, Sparkles, Users, BriefcaseBusiness, RefreshCw } from 'lucide-react';
import CreatePost from '../components/CreatePost';
import PostCard from '../components/PostCard';
import api from '../services/api';

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('skillora-user') || 'null') || {};
  } catch {
    return {};
  }
}

export default function Home() {
  const outlet = useOutletContext();
  const user = outlet?.user?.name ? outlet.user : readStoredUser();
  const firstName = (user?.name || '').trim().split(/\s+/)[0] || 'there';

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadPosts() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/posts');
      setPosts(data.posts || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load posts from the Skillora API. Please verify your session and backend connection.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  return (
    <div className="page-wrap">
      <section className="welcome-banner">
        <div>
          <span className="eyebrow light">YOUR PROFESSIONAL COMMUNITY</span>
          <h1>
            Hey, {firstName} <span>👋</span>
          </h1>
          <p>
            Discover what your colleagues are working on. Share your work and let your skills
            speak for themselves.
          </p>
        </div>
        <div className="welcome-art">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <Sparkles size={42} />
        </div>
      </section>
      <div className="feed-heading">
        <div>
          <h2>Employee feed</h2>
          <p>Ideas, projects and achievements from your organisation.</p>
        </div>
        <span className="feed-live">
          <i /> Organisation feed
        </span>
      </div>
      <CreatePost
        userName={user?.name}
        userImage={user?.profileImage}
        onCreated={(post) => setPosts((current) => [post, ...current])}
      />

      {error && (
        <div className="empty-state mb-4">
          <h3>Could not load organisation posts</h3>
          <p>{error}</p>
          <button
            type="button"
            onClick={loadPosts}
            className="primary-button compact mt-4"
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      <div className="feed-list">
        {loading ? (
          <div className="empty-state">
            <div className="loader" />
            <p>Loading your feed...</p>
          </div>
        ) : posts.length ? (
          posts.map((post) => <PostCard key={post._id || post.id} post={post} />)
        ) : !error ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Users size={25} />
            </div>
            <h3>Your feed starts here</h3>
            <p>
              When colleagues share projects, achievements and experiences, their posts will
              appear here. Be the first to share something with your organisation.
            </p>
            <div className="empty-actions">
              <span>
                <BriefcaseBusiness size={15} /> Share a project
              </span>
              <span>
                <Sparkles size={15} /> Highlight a skill
              </span>
            </div>
          </div>
        ) : null}
      </div>
      <div className="feed-note">
        <span>Skillora</span> helps teams discover capabilities through real work and evidence.{' '}
        <ArrowRight size={14} />
      </div>
    </div>
  );
}

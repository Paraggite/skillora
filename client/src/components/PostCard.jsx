import {
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  BriefcaseBusiness,
  Send,
} from 'lucide-react';
import { useState } from 'react';
import api from '../services/api';

export default function PostCard({ post }) {
  const [liked, setLiked] = useState(Boolean(post.liked));
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [likeBusy, setLikeBusy] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleLike() {
    if (likeBusy) return;
    setLikeBusy(true);
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));
    try {
      const { data } = await api.post(`/posts/${post._id}/like`);
      setLiked(data.liked);
      setLikesCount(data.likesCount);
    } catch {
      setLiked(!nextLiked);
      setLikesCount((c) => Math.max(0, c + (nextLiked ? -1 : 1)));
    } finally {
      setLikeBusy(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentText.trim() || commentBusy) return;
    setCommentBusy(true);
    try {
      const { data } = await api.post(`/posts/${post._id}/comment`, {
        content: commentText.trim(),
      });
      setComments((prev) => [...prev, data.comment]);
      setCommentsCount(data.commentsCount);
      setCommentText('');
    } catch {
    } finally {
      setCommentBusy(false);
    }
  }

  function handleShare() {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(`${post.authorName}: ${post.projectTitle || post.content}`)
        .catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <article className="post-card">
      <div className="post-head">
        <div className="avatar">
          {post.authorImage ? (
            <img src={post.authorImage} alt={post.authorName} className="avatar-img" />
          ) : (
            (post.authorName || 'E').charAt(0).toUpperCase()
          )}
        </div>
        <div className="post-author">
          <strong>{post.authorName}</strong>
          <span>
            {post.authorTitle || 'Employee'}
            {post.department ? ` · ${post.department}` : ''}
          </span>
          <small>
            {post.createdAt
              ? new Date(post.createdAt).toLocaleString([], {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })
              : 'Just now'}
          </small>
        </div>
        <button className="icon-button muted" aria-label="More options">
          <MoreHorizontal size={20} />
        </button>
      </div>

      {post.projectTitle && (
        <div className="post-project">
          <BriefcaseBusiness size={15} />
          {post.projectTitle}
        </div>
      )}

      <p className="post-body">{post.content}</p>

      {post.image && (
        <div className="post-attachment">
          <img src={post.image} alt={post.projectTitle || 'Post attachment'} />
        </div>
      )}

      {post.skills?.length > 0 && (
        <div className="tag-row">
          {post.skills.map((skill) => (
            <span className="skill-tag" key={skill}>
              {skill}
            </span>
          ))}
        </div>
      )}

      <div className="post-stats">
        <span>{likesCount} likes</span>
        <span>{commentsCount} comments</span>
      </div>

      <div className="post-actions">
        <button className={liked ? 'liked' : ''} onClick={handleLike} disabled={likeBusy}>
          <Heart size={17} fill={liked ? 'currentColor' : 'none'} /> Like
        </button>
        <button onClick={() => setShowComments((v) => !v)}>
          <MessageCircle size={17} /> Comment
        </button>
        <button onClick={handleShare}>
          <Share2 size={17} /> {copied ? 'Copied!' : 'Share'}
        </button>
      </div>

      {showComments && (
        <div className="post-comments">
          {comments.length > 0 && (
            <div className="comment-list">
              {comments.map((c, idx) => (
                <div className="comment-item" key={c._id || idx}>
                  <div className="comment-item-head">
                    <div className="avatar avatar-comment">
                      {c.authorImage ? (
                        <img
                          src={c.authorImage}
                          alt={c.authorName}
                          className="avatar-img"
                        />
                      ) : (
                        (c.authorName || 'E').charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="comment-meta">
                        <strong>{c.authorName}</strong>
                        <small>
                          {c.createdAt
                            ? new Date(c.createdAt).toLocaleString([], {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })
                            : 'Just now'}
                        </small>
                      </div>
                      <span>{c.content}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <form className="comment-form" onSubmit={handleAddComment}>
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
            />
            <button
              type="submit"
              className="primary-button compact"
              disabled={commentBusy || !commentText.trim()}
            >
              <Send size={13} />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

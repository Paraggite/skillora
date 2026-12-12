import { useState } from 'react';
import { ImagePlus, Plus, X, Trash2 } from 'lucide-react';
import api from '../services/api';

export default function CreatePost({ onCreated, userName, userImage }) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [image, setImage] = useState('');
  const [imageName, setImageName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function handleImageSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('Image attachment must be under 3 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      setImage(typeof reader.result === 'string' ? reader.result : '');
      setImageName(file.name);
    };
    reader.readAsDataURL(file);
  }

  async function submit(e) {
    e.preventDefault();
    if (!content.trim()) return;
    setBusy(true);
    setError('');
    const payload = {
      content,
      projectTitle,
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      image,
    };
    try {
      const { data } = await api.post('/posts', payload);
      onCreated(data.post || data);
      setContent('');
      setProjectTitle('');
      setSkillsText('');
      setImage('');
      setImageName('');
      setOpen(false);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not publish. Make sure the API server is running and you are signed in.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="composer-card">
      <div className="composer-top">
        <div className="avatar">
          {userImage ? (
            <img src={userImage} alt={userName || 'Employee'} className="avatar-img" />
          ) : (
            (userName || 'E').trim().charAt(0).toUpperCase()
          )}
        </div>
        <button className="composer-trigger" onClick={() => setOpen(true)}>
          Share a project, achievement or something you learned...
        </button>
      </div>
      <div className="composer-bottom">
        <button onClick={() => setOpen(true)}>
          <ImagePlus size={17} /> Add project details or image
        </button>
        <button className="primary-button compact" onClick={() => setOpen(true)}>
          <Plus size={16} /> Create post
        </button>
      </div>

      {open && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <form className="post-modal" onSubmit={submit}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">EMPLOYEE FEED</span>
                <h2>Create a post</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <label>What&apos;s happening?</label>
            <textarea
              autoFocus
              rows="5"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe the work you did, the challenge you solved, or something you learned..."
              required
            />
            <label>
              Project title <span className="optional">(optional)</span>
            </label>
            <input
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="e.g. Sales forecasting dashboard"
            />
            <label>
              Skills demonstrated <span className="optional">(comma separated)</span>
            </label>
            <input
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Python, SQL, communication"
            />
            <label>
              Image attachment <span className="optional">(optional, max 3 MB)</span>
            </label>
            <div className="upload-box">
              <ImagePlus size={18} />
              <span>{imageName || 'Attach a screenshot or project image'}</span>
              <input type="file" accept="image/*" onChange={handleImageSelect} />
            </div>
            {image && (
              <div className="post-image-preview-wrap">
                <img src={image} alt="Attachment preview" className="post-image-preview" />
                <button
                  type="button"
                  className="secondary-button mt-2"
                  onClick={() => {
                    setImage('');
                    setImageName('');
                  }}
                >
                  <Trash2 size={14} /> Remove image
                </button>
              </div>
            )}
            {error && <p className="form-error">{error}</p>}
            <div className="modal-footer">
              <span>Your post will be visible to colleagues in your organisation.</span>
              <button className="primary-button" disabled={busy || !content.trim()}>
                {busy ? 'Publishing...' : 'Publish post'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

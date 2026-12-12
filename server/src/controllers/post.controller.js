import Post from '../models/Post.js';
import Employee from '../models/Employee.js';

export async function listPosts(req, res, next) {
  try {
    const posts = await Post.find({
      $or: [{ visibility: 'organisation' }, { visibility: { $exists: false } }],
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('author', 'name')
      .populate('comments.author', 'name');

    const userIds = new Set();
    for (const p of posts) {
      if (p.author?._id) userIds.add(p.author._id.toString());
      for (const c of p.comments || []) {
        if (c.author?._id) userIds.add(c.author._id.toString());
      }
    }

    const profiles = userIds.size
      ? await Employee.find({ userId: { $in: [...userIds] } }).select(
          'userId designation department profileImage'
        )
      : [];
    const profileMap = new Map(profiles.map((emp) => [emp.userId.toString(), emp]));

    res.json({
      posts: posts.map((p) => formatPost(p, profileMap, req.user?.id)),
    });
  } catch (e) {
    next(e);
  }
}

export async function createPost(req, res, next) {
  try {
    const { content, projectTitle, skills = [], image = '' } = req.body;
    if (!content?.trim()) {
      return res.status(400).json({ message: 'Post content is required' });
    }

    const cleanImage = typeof image === 'string' ? image.trim() : '';
    if (cleanImage && cleanImage.length > 4 * 1024 * 1024) {
      return res.status(400).json({ message: 'Image attachment is too large (max 3 MB)' });
    }

    const post = await Post.create({
      author: req.user.id,
      content: content.trim(),
      projectTitle: projectTitle?.trim(),
      skills: [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))].slice(0, 15),
      image: cleanImage,
    });

    await post.populate('author', 'name');
    const profile = await Employee.findOne({ userId: req.user.id }).select(
      'userId designation department profileImage'
    );
    const profileMap = new Map(
      profile ? [[profile.userId.toString(), profile]] : []
    );

    res.status(201).json({ post: formatPost(post, profileMap, req.user.id) });
  } catch (e) {
    next(e);
  }
}

export async function toggleLike(req, res, next) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    const uid = req.user.id;
    const alreadyLiked = post.likes.some((id) => id.toString() === uid);
    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== uid);
    } else {
      post.likes.push(uid);
    }
    await post.save();
    res.json({ likesCount: post.likes.length, liked: !alreadyLiked });
  } catch (e) {
    next(e);
  }
}

export async function addComment(req, res, next) {
  try {
    const { content } = req.body;
    if (!content?.trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    post.comments.push({
      author: req.user.id,
      content: content.trim(),
    });
    await post.save();
    await post.populate('comments.author', 'name');

    const latest = post.comments[post.comments.length - 1];
    const empProfile = await Employee.findOne({ userId: req.user.id }).select(
      'profileImage'
    );

    res.status(201).json({
      commentsCount: post.comments.length,
      comment: {
        _id: latest._id,
        authorName: latest.author?.name || req.user.name || 'Employee',
        authorImage: empProfile?.profileImage || '',
        content: latest.content,
        createdAt: latest.createdAt,
      },
    });
  } catch (e) {
    next(e);
  }
}

function formatPost(p, profileMap, currentUserId = null) {
  const authorId = p.author?._id?.toString();
  const empProfile = authorId ? profileMap.get(authorId) : null;
  const liked = currentUserId
    ? p.likes.some((id) => id.toString() === String(currentUserId))
    : false;

  return {
    _id: p._id,
    authorName: p.author?.name || 'Employee',
    authorTitle: empProfile?.designation || '',
    department: empProfile?.department || '',
    authorImage: empProfile?.profileImage || '',
    content: p.content,
    projectTitle: p.projectTitle,
    skills: p.skills || [],
    image: p.image || '',
    likesCount: p.likes.length,
    liked,
    commentsCount: p.comments.length,
    comments: (p.comments || []).map((c) => {
      const cAuthorId = c.author?._id?.toString();
      const cEmp = cAuthorId ? profileMap.get(cAuthorId) : null;
      return {
        _id: c._id,
        authorName: c.author?.name || 'Employee',
        authorImage: cEmp?.profileImage || '',
        content: c.content,
        createdAt: c.createdAt,
      };
    }),
    createdAt: p.createdAt,
  };
}
